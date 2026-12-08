import type {
  AnalyticsSummaryDTO,
  AnalyticsWindow,
  BreakdownItem,
  ClickEventRecord,
  TimeSeriesPoint,
} from '@/shared/types';
import { analyticsQuerySchema } from '@/shared/validation';
import { getRepository } from '../repositories';
import { ValidationError } from './errors';

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;
const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function getWindowMs(window: AnalyticsWindow): number {
  switch (window) {
    case '1d':
      return DAY_MS;
    case '7d':
      return 7 * DAY_MS;
    case '30d':
      return 30 * DAY_MS;
  }
}

function formatHourLabel(date: Date): string {
  const hh = String(date.getUTCHours()).padStart(2, '0');
  return `${hh}:00`;
}

function formatDayLabel(date: Date): string {
  const month = SHORT_MONTHS[date.getUTCMonth()] ?? 'Jan';
  const day = date.getUTCDate();
  return `${month} ${day}`;
}

export function computeDeltaPercent(current: number, previous: number): number {
  if (previous === 0) {
    return current === 0 ? 0 : 100;
  }
  return Math.round(((current - previous) / previous) * 100);
}

function buildTimeSeries(
  window: AnalyticsWindow,
  currentEvents: ClickEventRecord[],
  now: Date,
): TimeSeriesPoint[] {
  const nowMs = now.getTime();

  if (window === '1d') {
    const latestHourStart = Math.floor(nowMs / HOUR_MS) * HOUR_MS;
    const firstBucketStart = latestHourStart - 23 * HOUR_MS;
    const counts = new Array<number>(24).fill(0);

    for (const event of currentEvents) {
      const ts = Date.parse(event.timestamp);
      if (Number.isNaN(ts)) continue;
      const idx = Math.max(0, Math.min(23, Math.floor((ts - firstBucketStart) / HOUR_MS)));
      counts[idx] += 1;
    }

    const points: TimeSeriesPoint[] = [];
    for (let i = 0; i < 24; i++) {
      const d = new Date(firstBucketStart + i * HOUR_MS);
      points.push({
        bucket: d.toISOString(),
        label: formatHourLabel(d),
        clicks: counts[i],
      });
    }
    return points;
  }

  const days = window === '7d' ? 7 : 30;
  const todayStart = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  const firstDayStart = todayStart - (days - 1) * DAY_MS;
  const counts = new Array<number>(days).fill(0);

  for (const event of currentEvents) {
    const ts = Date.parse(event.timestamp);
    if (Number.isNaN(ts)) continue;
    const idx = Math.max(0, Math.min(days - 1, Math.floor((ts - firstDayStart) / DAY_MS)));
    counts[idx] += 1;
  }

  const points: TimeSeriesPoint[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(firstDayStart + i * DAY_MS);
    points.push({
      bucket: d.toISOString().slice(0, 10),
      label: formatDayLabel(d),
      clicks: counts[i],
    });
  }
  return points;
}

function buildBreakdown(
  counts: Map<string, number>,
  totalClicks: number,
  limit = 10,
): BreakdownItem[] {
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([key, clicks]) => ({
      key,
      clicks,
      share:
        totalClicks === 0
          ? 0
          : Math.round((clicks / totalClicks) * 1000) / 10,
    }));
}

function incrementMap(map: Map<string, number>, key: string): void {
  map.set(key, (map.get(key) ?? 0) + 1);
}

export async function getAnalyticsSummary(
  workspaceId: string,
  input: unknown,
  now: Date = new Date(),
): Promise<AnalyticsSummaryDTO> {
  const parsed = analyticsQuerySchema.safeParse(input ?? {});
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message ?? 'Invalid analytics query parameters.',
      parsed.error.flatten(),
    );
  }

  const { window, linkId, campaignId } = parsed.data;
  const nowMs = now.getTime();
  const windowMs = getWindowMs(window);
  const currentStartMs = nowMs - windowMs;
  const prevStartMs = nowMs - 2 * windowMs;

  const repo = getRepository();
  const [events, workspaceLinks, workspaceCampaigns] = await Promise.all([
    repo.queryClickEvents({
      workspaceId,
      startIso: new Date(prevStartMs).toISOString(),
      endIso: now.toISOString(),
      linkId,
      campaignId,
    }),
    repo.listLinks(workspaceId),
    repo.listCampaigns(workspaceId),
  ]);

  const currentEvents: ClickEventRecord[] = [];
  const previousEvents: ClickEventRecord[] = [];

  for (const event of events) {
    const ts = Date.parse(event.timestamp);
    if (Number.isNaN(ts)) continue;
    if (ts >= currentStartMs && ts <= nowMs) {
      currentEvents.push(event);
    } else if (ts >= prevStartMs && ts < currentStartMs) {
      previousEvents.push(event);
    }
  }

  const totalClicks = currentEvents.length;
  const previousPeriodClicks = previousEvents.length;
  const deltaPercent = computeDeltaPercent(totalClicks, previousPeriodClicks);
  const timeSeries = buildTimeSeries(window, currentEvents, now);

  const linkMap = new Map(workspaceLinks.map((l) => [l.id, l]));
  const campaignMap = new Map(workspaceCampaigns.map((c) => [c.id, c]));

  const linkCounts = new Map<string, { alias: string; clicks: number }>();
  const campaignCounts = new Map<string, number>();
  const utmSourcesMap = new Map<string, number>();
  const utmCampaignsMap = new Map<string, number>();
  const referrersMap = new Map<string, number>();
  const devicesMap = new Map<string, number>();
  const osMap = new Map<string, number>();
  const browsersMap = new Map<string, number>();
  const countriesMap = new Map<string, number>();

  for (const event of currentEvents) {
    if (event.linkId) {
      const prev = linkCounts.get(event.linkId);
      const knownLink = linkMap.get(event.linkId);
      const alias = event.alias ?? knownLink?.alias ?? event.linkId;
      linkCounts.set(event.linkId, {
        alias,
        clicks: (prev?.clicks ?? 0) + 1,
      });
    }

    if (event.campaignId) {
      incrementMap(campaignCounts, event.campaignId);
    }

    if (event.utm?.source) {
      incrementMap(utmSourcesMap, event.utm.source);
    }
    if (event.utm?.campaign) {
      incrementMap(utmCampaignsMap, event.utm.campaign);
    }

    incrementMap(referrersMap, event.referrerHost || 'direct');
    incrementMap(devicesMap, event.device || 'unknown');
    incrementMap(osMap, event.os || 'Other');
    incrementMap(browsersMap, event.browser || 'Other');
    incrementMap(countriesMap, event.coarseGeo?.country || 'Unknown');
  }

  const topLinks = Array.from(linkCounts.entries())
    .sort((a, b) => b[1].clicks - a[1].clicks || a[1].alias.localeCompare(b[1].alias))
    .slice(0, 10)
    .map(([id, info]) => {
      const known = linkMap.get(id);
      return {
        linkId: id,
        alias: known?.alias ?? info.alias,
        destinationUrl: known?.destinationUrl ?? '',
        clicks: info.clicks,
      };
    });

  const topCampaigns = Array.from(campaignCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([id, clicks]) => ({
      campaignId: id,
      name: campaignMap.get(id)?.name ?? id,
      clicks,
    }));

  return {
    window,
    totalClicks,
    previousPeriodClicks,
    deltaPercent,
    timeSeries,
    topLinks,
    topCampaigns,
    utmSources: buildBreakdown(utmSourcesMap, totalClicks),
    utmCampaigns: buildBreakdown(utmCampaignsMap, totalClicks),
    referrers: buildBreakdown(referrersMap, totalClicks),
    devices: buildBreakdown(devicesMap, totalClicks),
    operatingSystems: buildBreakdown(osMap, totalClicks),
    browsers: buildBreakdown(browsersMap, totalClicks),
    countries: buildBreakdown(countriesMap, totalClicks),
  };
}
