import { randomUUID } from 'node:crypto';
import { UTM_FIELD_MAX_LENGTH } from '@/shared/constants';
import type {
  ClickEventRecord,
  DeviceCategory,
  UtmParams,
} from '@/shared/types';
import {
  extractClientIp,
  hashVisitorIp,
  readHeader,
  type HeaderSource,
} from './security';

export interface ParsedUserAgent {
  device: DeviceCategory;
  os: string;
  browser: string;
}

const BOT_PATTERN =
  /\b(bot|crawler|spider|slurp|bingpreview|facebookexternalhit|whatsapp|telegrambot|discordbot|curl|wget|python-requests|go-http-client|headless|playwright|puppeteer|lighthouse)\b/i;

function detectOs(ua: string): string {
  if (/iphone|ipad|ipod/i.test(ua)) return 'iOS';
  if (/android/i.test(ua)) return 'Android';
  if (/cros/i.test(ua)) return 'ChromeOS';
  if (/windows/i.test(ua)) return 'Windows';
  if (/macintosh|mac os x/i.test(ua)) return 'macOS';
  if (/linux|x11/i.test(ua)) return 'Linux';
  return 'Other';
}

function detectBrowser(ua: string, isBot: boolean): string {
  if (isBot) return 'Bot/CLI';
  if (/edg\/|edga\/|edgios\/|edge\//i.test(ua)) return 'Edge';
  if (/opr\/|opera/i.test(ua)) return 'Opera';
  if (/firefox|fxios/i.test(ua)) return 'Firefox';
  if (/chrome|crios|chromium/i.test(ua)) return 'Chrome';
  if (/safari/i.test(ua)) return 'Safari';
  return 'Other';
}

export function parseUserAgent(uaRaw: string | null | undefined): ParsedUserAgent {
  const ua = uaRaw?.trim() ?? '';
  if (!ua) {
    return { device: 'unknown', os: 'Other', browser: 'Other' };
  }

  const isBot = BOT_PATTERN.test(ua);
  const os = detectOs(ua);
  const browser = detectBrowser(ua, isBot);

  if (isBot) {
    return { device: 'bot', os, browser };
  }

  const isAndroid = /android/i.test(ua);
  const hasMobileToken = /mobile/i.test(ua);

  if (/ipad|tablet|playbook|silk|kindle/i.test(ua) || (isAndroid && !hasMobileToken)) {
    return { device: 'tablet', os, browser };
  }

  if (
    /iphone|ipod|windows phone|blackberry|opera mini|iemobile|mobile/i.test(ua) ||
    (isAndroid && hasMobileToken)
  ) {
    return { device: 'mobile', os, browser };
  }

  if (/windows|macintosh|mac os x|linux|x11|cros/i.test(ua)) {
    return { device: 'desktop', os, browser };
  }

  return { device: 'unknown', os, browser };
}

export function sanitizeReferrer(refererHeader: string | null | undefined): string {
  const trimmed = refererHeader?.trim();
  if (!trimmed) return 'direct';
  try {
    const parsed = new URL(trimmed);
    if (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      parsed.hostname
    ) {
      return parsed.hostname.toLowerCase();
    }
    return 'direct';
  } catch {
    return 'direct';
  }
}

export function extractCoarseGeo(headers: HeaderSource): { country: string } {
  const candidates = [
    readHeader(headers, 'x-vercel-ip-country'),
    readHeader(headers, 'cf-ipcountry'),
    readHeader(headers, 'x-country-code'),
  ];

  for (const raw of candidates) {
    const trimmed = raw?.trim().toUpperCase();
    if (!trimmed) continue;
    if (trimmed === 'XX' || trimmed === 'T1') continue;
    if (/^[A-Z]{2}$/.test(trimmed)) {
      return { country: trimmed };
    }
  }

  return { country: 'Unknown' };
}

const UTM_FIELDS: Array<{ field: keyof UtmParams; queryKey: string }> = [
  { field: 'source', queryKey: 'utm_source' },
  { field: 'medium', queryKey: 'utm_medium' },
  { field: 'campaign', queryKey: 'utm_campaign' },
  { field: 'term', queryKey: 'utm_term' },
  { field: 'content', queryKey: 'utm_content' },
];

export function cleanUtmParams(utm?: UtmParams | null): UtmParams | undefined {
  if (!utm) return undefined;
  const cleaned: UtmParams = {};
  for (const { field } of UTM_FIELDS) {
    const raw = utm[field];
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (trimmed.length > 0) {
        cleaned[field] = trimmed.slice(0, UTM_FIELD_MAX_LENGTH);
      }
    }
  }
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

export function mergeUtmRecords(
  base?: UtmParams | null,
  override?: UtmParams | null,
): UtmParams | undefined {
  const cleanBase = cleanUtmParams(base);
  const cleanOverride = cleanUtmParams(override);
  if (!cleanBase && !cleanOverride) return undefined;
  const merged: UtmParams = {
    ...cleanBase,
    ...cleanOverride,
  };
  return Object.keys(merged).length > 0 ? merged : undefined;
}

export type InboundQueryInput =
  | URLSearchParams
  | Record<string, string | string[] | undefined>
  | undefined;

function readQueryParam(input: InboundQueryInput, key: string): string | undefined {
  if (!input) return undefined;
  let raw: string | undefined;
  if (input instanceof URLSearchParams) {
    raw = input.get(key) ?? undefined;
  } else {
    const val = input[key];
    raw = Array.isArray(val) ? val[0] : val;
  }
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, UTM_FIELD_MAX_LENGTH);
}

export function utmParamsToSearchParams(utm?: UtmParams): URLSearchParams {
  const params = new URLSearchParams();
  if (!utm) return params;
  for (const { field, queryKey } of UTM_FIELDS) {
    const val = utm[field]?.trim();
    if (val) {
      params.set(queryKey, val.slice(0, UTM_FIELD_MAX_LENGTH));
    }
  }
  return params;
}

export function mergeUtmAndBuildDestination(
  baseUrl: string,
  defaultUtm?: UtmParams,
  inboundQuery?: InboundQueryInput,
): { finalUrl: string; capturedUtm: UtmParams } {
  let parsed: URL;
  try {
    parsed = new URL(baseUrl);
  } catch {
    return {
      finalUrl: baseUrl,
      capturedUtm: {},
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      finalUrl: baseUrl,
      capturedUtm: {},
    };
  }

  const capturedUtm: UtmParams = {};

  for (const { field, queryKey } of UTM_FIELDS) {
    const existing = parsed.searchParams.get(queryKey)?.trim();
    const fallbackDefault = defaultUtm?.[field]?.trim();

    if (!existing && fallbackDefault) {
      parsed.searchParams.set(
        queryKey,
        fallbackDefault.slice(0, UTM_FIELD_MAX_LENGTH),
      );
    }

    const inboundVal = readQueryParam(inboundQuery, queryKey);
    if (inboundVal) {
      parsed.searchParams.set(queryKey, inboundVal);
    }

    const effective = parsed.searchParams.get(queryKey)?.trim();
    if (effective) {
      capturedUtm[field] = effective.slice(0, UTM_FIELD_MAX_LENGTH);
    }
  }

  return {
    finalUrl: parsed.toString(),
    capturedUtm,
  };
}

export interface ClickTelemetryInput {
  headers: HeaderSource;
  workspaceId: string;
  linkId?: string;
  alias?: string;
  campaignId?: string;
  bioPageId?: string;
  bioItemId?: string;
  utm?: UtmParams;
  now?: Date;
}

export function buildClickEventRecord(input: ClickTelemetryInput): ClickEventRecord {
  const timestampDate = input.now ?? new Date();
  const timestamp = timestampDate.toISOString();
  const dayKey = timestamp.slice(0, 10);

  const ua = parseUserAgent(readHeader(input.headers, 'user-agent'));
  const referrerHost = sanitizeReferrer(readHeader(input.headers, 'referer'));
  const coarseGeo = extractCoarseGeo(input.headers);
  const rawIp = extractClientIp(input.headers);
  const ipHash = hashVisitorIp(rawIp);

  return {
    id: randomUUID(),
    workspaceId: input.workspaceId,
    ...(input.linkId ? { linkId: input.linkId } : {}),
    ...(input.alias ? { alias: input.alias } : {}),
    ...(input.campaignId ? { campaignId: input.campaignId } : {}),
    ...(input.bioPageId ? { bioPageId: input.bioPageId } : {}),
    ...(input.bioItemId ? { bioItemId: input.bioItemId } : {}),
    timestamp,
    dayKey,
    referrerHost,
    device: ua.device,
    os: ua.os,
    browser: ua.browser,
    utm: input.utm ?? {},
    coarseGeo,
    ipHash,
  };
}
