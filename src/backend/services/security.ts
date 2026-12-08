import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import {
  WORKSPACE_SESSION_COOKIE_NAME,
  WORKSPACE_SESSION_MAX_AGE_SECONDS,
} from '@/shared/constants';
import type { WorkspaceSessionPayload } from '@/shared/types';
import {
  getIpHashSalt,
  getWorkspaceSessionSecret,
  isProductionEnv,
} from '../config/env';
import { RateLimitError } from './errors';

export type HeaderSource =
  | Headers
  | Record<string, string | string[] | undefined>
  | { get(name: string): string | null };

export function readHeader(headers: HeaderSource, name: string): string | null {
  if (typeof (headers as { get?: unknown }).get === 'function') {
    return (headers as { get(n: string): string | null }).get(name);
  }
  const record = headers as Record<string, string | string[] | undefined>;
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(record)) {
    if (k.toLowerCase() === target) {
      if (Array.isArray(v)) return v[0] ?? null;
      return v ?? null;
    }
  }
  return null;
}

function hmacSignSessionPayload(encodedPayload: string, secret: string): string {
  return createHmac('sha256', secret).update(encodedPayload).digest('base64url');
}

export function signWorkspaceSession(payload: {
  workspaceId: string;
  normalizedName: string;
  iat?: number;
}): string {
  const fullPayload: WorkspaceSessionPayload = {
    workspaceId: payload.workspaceId,
    normalizedName: payload.normalizedName,
    iat: payload.iat ?? Date.now(),
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = hmacSignSessionPayload(encoded, getWorkspaceSessionSecret());
  return `${encoded}.${sig}`;
}

export function verifyWorkspaceSession(
  token: string | undefined | null,
  nowMs: number = Date.now(),
): WorkspaceSessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0 || dotIdx === token.length - 1) return null;

  const encoded = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  if (!encoded || !providedSig || providedSig.includes('.')) return null;

  const expectedSig = hmacSignSessionPayload(encoded, getWorkspaceSessionSecret());
  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');

  if (providedBuf.length !== expectedBuf.length) return null;
  if (!timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as Partial<WorkspaceSessionPayload>;

    if (
      typeof decoded.workspaceId !== 'string' ||
      !decoded.workspaceId ||
      typeof decoded.normalizedName !== 'string' ||
      !decoded.normalizedName ||
      typeof decoded.iat !== 'number' ||
      !Number.isFinite(decoded.iat)
    ) {
      return null;
    }

    const ageMs = nowMs - decoded.iat;
    if (ageMs > WORKSPACE_SESSION_MAX_AGE_SECONDS * 1000 || ageMs < -60_000) {
      return null;
    }

    return {
      workspaceId: decoded.workspaceId,
      normalizedName: decoded.normalizedName,
      iat: decoded.iat,
    };
  } catch {
    return null;
  }
}

export interface SessionCookieOptions {
  name: string;
  httpOnly: true;
  sameSite: 'lax';
  path: '/';
  secure: boolean;
  maxAge: number;
}

export function getSessionCookieOptions(): SessionCookieOptions {
  return {
    name: WORKSPACE_SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: isProductionEnv(),
    maxAge: WORKSPACE_SESSION_MAX_AGE_SECONDS,
  };
}

export function getClearedSessionCookieOptions(): SessionCookieOptions {
  return {
    name: WORKSPACE_SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: isProductionEnv(),
    maxAge: 0,
  };
}

export function parseSessionCookieFromHeaders(headers: HeaderSource): string | null {
  const cookieHeader = readHeader(headers, 'cookie');
  if (!cookieHeader) return null;

  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const eqIdx = pair.indexOf('=');
    if (eqIdx === -1) continue;
    const key = pair.slice(0, eqIdx).trim();
    if (key === WORKSPACE_SESSION_COOKIE_NAME) {
      const rawVal = pair.slice(eqIdx + 1).trim();
      try {
        return decodeURIComponent(rawVal);
      } catch {
        return rawVal;
      }
    }
  }
  return null;
}

export function hashPassword(password: string): string {
  const saltHex = randomBytes(16).toString('hex');
  const hashHex = scryptSync(password, saltHex, 64).toString('hex');
  return `scrypt$${saltHex}$${hashHex}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!password || !storedHash) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;

  const [, saltHex, expectedHex] = parts;
  if (!saltHex || !expectedHex) return false;

  try {
    const derived = scryptSync(password, saltHex, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function extractClientIp(headers: HeaderSource): string | null {
  const forwardedFor = readHeader(headers, 'x-forwarded-for');
  if (forwardedFor) {
    const firstHop = forwardedFor.split(',')[0]?.trim();
    if (firstHop) return firstHop;
  }
  const realIp = readHeader(headers, 'x-real-ip')?.trim();
  if (realIp) return realIp;
  return null;
}

export function hashVisitorIp(rawIp: string | null | undefined): string {
  const trimmed = rawIp?.trim();
  if (!trimmed) return 'anonymous';
  return createHmac('sha256', getIpHashSalt())
    .update(trimmed)
    .digest('hex')
    .slice(0, 32);
}

interface RateLimitBucket {
  timestamps: number[];
  windowMs: number;
}

const globalForRateLimit = globalThis as unknown as {
  __urlShortenerRateLimits?: Map<string, RateLimitBucket>;
  __urlShortenerRateLimitLastPrune?: number;
};

function getRateLimitMap(): Map<string, RateLimitBucket> {
  if (!globalForRateLimit.__urlShortenerRateLimits) {
    globalForRateLimit.__urlShortenerRateLimits = new Map();
    globalForRateLimit.__urlShortenerRateLimitLastPrune = Date.now();
  }
  return globalForRateLimit.__urlShortenerRateLimits;
}

function pruneRateLimitBuckets(nowMs: number): void {
  const map = getRateLimitMap();
  const lastPrune = globalForRateLimit.__urlShortenerRateLimitLastPrune ?? 0;

  if (nowMs - lastPrune < 60_000 && map.size <= 1000) {
    return;
  }

  for (const [key, bucket] of map.entries()) {
    const cutoff = nowMs - bucket.windowMs;
    const active = bucket.timestamps.filter((ts) => ts > cutoff);
    if (active.length === 0) {
      map.delete(key);
    } else {
      bucket.timestamps = active;
    }
  }

  globalForRateLimit.__urlShortenerRateLimitLastPrune = nowMs;
}

export interface RateLimitCheckResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function checkRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
  nowMs?: number;
}): RateLimitCheckResult {
  const nowMs = params.nowMs ?? Date.now();
  pruneRateLimitBuckets(nowMs);

  const map = getRateLimitMap();
  const cutoff = nowMs - params.windowMs;
  const existing = map.get(params.key);
  const recent = existing ? existing.timestamps.filter((ts) => ts > cutoff) : [];

  if (recent.length >= params.limit) {
    const oldest = recent[0] ?? nowMs;
    const retryAfterMs = Math.max(1000, oldest + params.windowMs - nowMs);
    map.set(params.key, { timestamps: recent, windowMs: params.windowMs });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  recent.push(nowMs);
  map.set(params.key, { timestamps: recent, windowMs: params.windowMs });
  return {
    allowed: true,
    remaining: Math.max(0, params.limit - recent.length),
    retryAfterSeconds: 0,
  };
}

export function enforceRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
  message?: string;
  nowMs?: number;
}): void {
  const result = checkRateLimit(params);
  if (!result.allowed) {
    throw new RateLimitError(
      params.message ?? 'Too many requests. Please try again shortly.',
      result.retryAfterSeconds,
    );
  }
}

export function resetRateLimiterForTesting(): void {
  getRateLimitMap().clear();
  globalForRateLimit.__urlShortenerRateLimitLastPrune = Date.now();
}

export const RATE_LIMIT_POLICIES = {
  UNLOCK_LINK: { limit: 10, windowMs: 60_000 },
  CREATE_WORKSPACE: { limit: 30, windowMs: 60_000 },
  ENTER_WORKSPACE: { limit: 20, windowMs: 60_000 },
} as const;
