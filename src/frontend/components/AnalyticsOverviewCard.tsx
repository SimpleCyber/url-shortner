'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  BarChart3,
  Globe,
  Link2,
  MonitorSmartphone,
  Tag,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type {
  AnalyticsSummaryDTO,
  AnalyticsWindow,
  TimeSeriesPoint,
} from '@/shared/types';

interface EngagementChartProps {
  points: TimeSeriesPoint[];
  heightClass?: string;
}

function buildSmoothPath(coords: Array<{ x: number; y: number }>): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;

  let path = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  for (let i = 0; i < coords.length - 1; i += 1) {
    const p0 = coords[Math.max(0, i - 1)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(coords.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    path += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return path;
}

export function EngagementChart({
  points,
  heightClass = 'h-52 sm:h-56',
}: EngagementChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 640;
  const height = 210;
  const padX = 20;
  const padTop = 20;
  const padBottom = 32;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const { coords, linePath, areaPath, labelIndices } = useMemo(() => {
    if (points.length === 0) {
      return { coords: [], linePath: '', areaPath: '', labelIndices: [] as number[] };
    }
    const maxClicks = Math.max(1, ...points.map((p) => p.clicks));
    const stepX = points.length > 1 ? plotW / (points.length - 1) : 0;

    const computed = points.map((p, idx) => {
      const x = points.length > 1 ? padX + idx * stepX : padX + plotW / 2;
      const ratio = p.clicks / maxClicks;
      const y = padTop + plotH - ratio * plotH;
      return { x, y };
    });

    const smooth = buildSmoothPath(computed);
    const baselineY = padTop + plotH;
    const area =
      computed.length > 0
        ? `${smooth} L ${computed[computed.length - 1].x.toFixed(2)} ${baselineY.toFixed(2)} L ${computed[0].x.toFixed(2)} ${baselineY.toFixed(2)} Z`
        : '';

    const maxLabels = 7;
    const indices: number[] = [];
    if (points.length <= maxLabels) {
      for (let i = 0; i < points.length; i += 1) indices.push(i);
    } else {
      for (let i = 0; i < maxLabels; i += 1) {
        indices.push(Math.round((i * (points.length - 1)) / (maxLabels - 1)));
      }
    }

    return {
      coords: computed,
      linePath: smooth,
      areaPath: area,
      labelIndices: Array.from(new Set(indices)),
    };
  }, [points, plotW, plotH]);

  if (points.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400">
        No engagement data in this period yet.
      </div>
    );
  }

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;
  const activeCoord = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className={`w-full ${heightClass} select-none overflow-visible`}
        role="img"
        aria-label="Engagement time series chart"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <defs>
          <linearGradient id="bitlyAreaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2A5BD7" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#2A5BD7" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines */}
        {[0, 0.33, 0.66, 1].map((frac) => {
          const y = padTop + plotH * frac;
          return (
            <line
              key={frac}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              strokeWidth="1"
              strokeDasharray={frac === 1 ? undefined : '4 4'}
              className="stroke-slate-200 dark:stroke-slate-800"
            />
          );
        })}

        {/* Area & Line */}
        {areaPath && <path d={areaPath} fill="url(#bitlyAreaFill)" />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="#2A5BD7"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Interactive hover targets */}
        {coords.map((pt, idx) => (
          <g key={points[idx].bucket}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoveredIdx === idx ? 5 : 2.5}
              fill={hoveredIdx === idx ? '#2A5BD7' : '#FFFFFF'}
              stroke="#2A5BD7"
              strokeWidth="2"
              className="transition-all"
            />
            <rect
              x={pt.x - plotW / Math.max(points.length * 2, 2)}
              y={padTop}
              width={Math.max(plotW / Math.max(points.length, 1), 16)}
              height={plotH + 10}
              fill="transparent"
              onMouseEnter={() => setHoveredIdx(idx)}
              onFocus={() => setHoveredIdx(idx)}
            />
          </g>
        ))}

        {/* X-Axis Labels */}
        {labelIndices.map((idx) => (
          <text
            key={idx}
            x={coords[idx].x}
            y={height - 8}
            textAnchor="middle"
            className="fill-slate-400 text-[11px] font-medium"
          >
            {points[idx].label}
          </text>
        ))}

        {/* Hover Tooltip */}
        {activePoint && activeCoord && (
          <g
            transform={`translate(${Math.min(Math.max(activeCoord.x, 70), width - 70)}, ${Math.max(activeCoord.y - 16, 26)})`}
          >
            <rect
              x="-58"
              y="-24"
              width="116"
              height="24"
              rx="6"
              fill="#111827"
            />
            <text
              x="0"
              y="-8"
              textAnchor="middle"
              className="fill-white text-[11px] font-semibold"
            >
              {activePoint.label}: {activePoint.clicks} clicks
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

interface AnalyticsOverviewCardProps {
  analytics: AnalyticsSummaryDTO | null;
  windowRange: AnalyticsWindow;
  onWindowChange: (w: AnalyticsWindow) => void;
  loading?: boolean;
}

type InsightTab = 'links' | 'sources' | 'devices' | 'campaigns';

export function AnalyticsOverviewCard({
  analytics,
  windowRange,
  onWindowChange,
  loading = false,
}: AnalyticsOverviewCardProps) {
  const [insightTab, setInsightTab] = useState<InsightTab>('links');

  const windowTitle =
    windowRange === '1d'
      ? 'last 24 hours'
      : windowRange === '7d'
        ? 'last 7 days'
        : 'last 30 days';

  const totalClicks = analytics?.totalClicks ?? 0;
  const prevClicks = analytics?.previousPeriodClicks ?? 0;
  const delta = analytics?.deltaPercent ?? 0;

  return (
    <section className="rounded-lg border border-[#DBE0EB] bg-white p-4 shadow-xs sm:p-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.55fr_1fr]">
        {/* Left Chart Panel */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-600">
                Total engagements, {windowTitle}
              </p>
              <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
                <span
                  data-testid="overview-total-clicks"
                  className="text-3xl font-extrabold tracking-tight tabular-nums text-[#0B1736]"
                >
                  {loading ? '—' : totalClicks.toLocaleString()}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                    delta >= 0
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                  }`}
                >
                  {delta >= 0 ? (
                    <TrendingUp className="h-3.5 w-3.5" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5" />
                  )}
                  {delta >= 0 ? `+${delta}%` : `${delta}%`} vs {prevClicks.toLocaleString()} prev
                  period
                </span>
              </div>
            </div>

            {/* 1d / 7d / 30d Segmented Control */}
            <div
              role="group"
              aria-label="Analytics time range"
              className="inline-flex rounded-md border border-[#E2E7F0] bg-[#F4F6FA] p-0.5"
            >
              {(['1d', '7d', '30d'] as AnalyticsWindow[]).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => onWindowChange(w)}
                  className={`rounded px-3 py-1 text-xs font-semibold transition ${
                    windowRange === w
                      ? 'bg-white text-[#0B1736] shadow-2xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-[#0B1736] dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4">
            <EngagementChart points={analytics?.timeSeries ?? []} />
          </div>
        </div>

        {/* Right Insights Panel */}
        <div className="flex flex-col justify-between rounded-lg border border-[#E2E7F0] bg-[#FAFBFD] p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <BarChart3 className="h-4 w-4 text-[#2A5BD7]" />
                <h3 className="text-sm font-bold text-[#0B1736]">Insights &amp; Breakdowns</h3>
              </div>
              <Link
                href="/analytics"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2A5BD7] hover:text-[#1E46B3]"
              >
                <span>Full report</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Clickable Summary Chips */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setInsightTab('links')}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                  insightTab === 'links'
                    ? 'border-[#2A5BD7] bg-[#EEF4FF] text-[#2A5BD7] dark:border-[#5B8DEF] dark:bg-[#2A5BD7]/20 dark:text-[#8CB4FF]'
                    : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Link2 className="h-3 w-3" />
                Top links
              </button>
              <button
                type="button"
                onClick={() => setInsightTab('sources')}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                  insightTab === 'sources'
                    ? 'border-[#2A5BD7] bg-[#EEF4FF] text-[#2A5BD7] dark:border-[#5B8DEF] dark:bg-[#2A5BD7]/20 dark:text-[#8CB4FF]'
                    : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Globe className="h-3 w-3" />
                Referrers
              </button>
              <button
                type="button"
                onClick={() => setInsightTab('devices')}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                  insightTab === 'devices'
                    ? 'border-[#2A5BD7] bg-[#EEF4FF] text-[#2A5BD7] dark:border-[#5B8DEF] dark:bg-[#2A5BD7]/20 dark:text-[#8CB4FF]'
                    : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <MonitorSmartphone className="h-3 w-3" />
                Devices &amp; OS
              </button>
              <button
                type="button"
                onClick={() => setInsightTab('campaigns')}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                  insightTab === 'campaigns'
                    ? 'border-[#2A5BD7] bg-[#EEF4FF] text-[#2A5BD7] dark:border-[#5B8DEF] dark:bg-[#2A5BD7]/20 dark:text-[#8CB4FF]'
                    : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Tag className="h-3 w-3" />
                Campaigns
              </button>
            </div>

            {/* Active Breakdown List */}
            <div className="mt-4 space-y-2">
              {insightTab === 'links' && (
                <>
                  {(analytics?.topLinks ?? []).slice(0, 4).map((item) => (
                    <div
                      key={item.linkId}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-mono font-semibold text-slate-900">
                          /r/{item.alias}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {item.destinationUrl}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-800">
                        {item.clicks}
                      </span>
                    </div>
                  ))}
                  {(analytics?.topLinks ?? []).length === 0 && (
                    <p className="rounded-xl border border-dashed border-slate-200 bg-white p-3 text-xs text-slate-500">
                      Share a short link to start seeing top performing links.
                    </p>
                  )}
                </>
              )}

              {insightTab === 'sources' && (
                <>
                  {(analytics?.referrers ?? []).slice(0, 4).map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    >
                      <span className="truncate font-medium text-slate-800">{item.key}</span>
                      <span className="shrink-0 font-semibold text-slate-700">
                        {item.clicks} ({item.share}%)
                      </span>
                    </div>
                  ))}
                  {(analytics?.referrers ?? []).length === 0 && (
                    <p className="rounded-xl border border-dashed border-slate-200 bg-white p-3 text-xs text-slate-500">
                      No referrer metrics captured yet.
                    </p>
                  )}
                </>
              )}

              {insightTab === 'devices' && (
                <>
                  {(analytics?.devices ?? []).slice(0, 4).map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    >
                      <span className="capitalize font-medium text-slate-800">{item.key}</span>
                      <span className="shrink-0 font-semibold text-slate-700">
                        {item.clicks} ({item.share}%)
                      </span>
                    </div>
                  ))}
                  {(analytics?.devices ?? []).length === 0 && (
                    <p className="rounded-xl border border-dashed border-slate-200 bg-white p-3 text-xs text-slate-500">
                      No device/OS metrics captured yet.
                    </p>
                  )}
                </>
              )}

              {insightTab === 'campaigns' && (
                <>
                  {(analytics?.topCampaigns ?? []).slice(0, 4).map((item) => (
                    <div
                      key={item.campaignId}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    >
                      <span className="truncate font-medium text-slate-800">{item.name}</span>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-800">
                        {item.clicks}
                      </span>
                    </div>
                  ))}
                  {(analytics?.topCampaigns ?? []).length === 0 && (
                    <p className="rounded-xl border border-dashed border-slate-200 bg-white p-3 text-xs text-slate-500">
                      Assign links to campaigns to track campaign performance.
                    </p>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-200/80 pt-3 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <BarChart3 className="h-3.5 w-3.5 text-[#2A5BD7]" />
              Privacy-safe telemetry
            </span>
            <Link href="/links" className="font-semibold text-slate-700 hover:text-[#2A5BD7]">
              Manage links →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
