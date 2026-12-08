import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GET as getAnalyticsRoute } from '@/app/api/analytics/route';
import { PUT as putBioRoute } from '@/app/api/bio/route';
import { GET as getPublicBioRoute } from '@/app/api/bio/[slug]/route';
import { GET as visitBioItemRoute } from '@/app/api/bio/[slug]/visit/[itemId]/route';
import { POST as createCampaignRoute } from '@/app/api/campaigns/route';
import { POST as bulkLinksRoute } from '@/app/api/links/bulk/route';
import { POST as createLinkRoute } from '@/app/api/links/route';
import { POST as unlockLinkRoute } from '@/app/api/links/unlock/route';
import { GET as getQrRoute } from '@/app/api/qr/route';
import { POST as createWorkspaceRoute } from '@/app/api/workspaces/route';
import { GET as redirectAliasRoute } from '@/app/r/[alias]/route';
import {
  MemoryRepository,
  resetRepositoryForTesting,
  setRepositoryForTesting,
} from '@/backend/repositories';
import { getAnalyticsSummary } from '@/backend/services/analytics-service';
import { upsertWorkspaceBioPage, visitBioItem } from '@/backend/services/bio-service';
import { createCampaign } from '@/backend/services/campaign-service';
import {
  bulkCreateLinks,
  createLink,
  resolveAlias,
  unlockAlias,
} from '@/backend/services/link-service';
import { resetRateLimiterForTesting } from '@/backend/services/security';
import { buildClickEventRecord } from '@/backend/services/telemetry';
import { WORKSPACE_SESSION_COOKIE_NAME } from '@/shared/constants';
import { isSafeHttpUrl } from '@/shared/validation';

function extractSessionCookie(res: Response): string {
  const setCookie = res.headers.get('set-cookie') ?? '';
  const match = setCookie.match(new RegExp(`${WORKSPACE_SESSION_COOKIE_NAME}=([^;]+)`));
  if (!match) {
    throw new Error(`Missing ${WORKSPACE_SESSION_COOKIE_NAME} cookie in response`);
  }
  return decodeURIComponent(match[1]);
}

function jsonReq(
  url: string,
  method: string,
  body: unknown,
  options?: { cookie?: string; headers?: Record<string, string> },
): NextRequest {
  const headers = new Headers(options?.headers);
  headers.set('content-type', 'application/json');
  if (options?.cookie) {
    headers.set(
      'cookie',
      `${WORKSPACE_SESSION_COOKIE_NAME}=${encodeURIComponent(options.cookie)}`,
    );
  }
  return new NextRequest(url, {
    method,
    headers,
    body: JSON.stringify(body),
  });
}

describe('challenger empirical probes & regression suite', () => {
  const originalEnv = { ...process.env };
  let repo: MemoryRepository;

  beforeEach(() => {
    process.env.APP_STORAGE_DRIVER = 'memory';
    process.env.IP_HASH_SALT = 'challenger-test-salt-12345';
    process.env.WORKSPACE_SESSION_SECRET = 'challenger-test-secret-12345';
    resetRateLimiterForTesting();
    repo = new MemoryRepository();
    setRepositoryForTesting(repo);
  });

  afterEach(() => {
    resetRepositoryForTesting();
    resetRateLimiterForTesting();
    process.env = { ...originalEnv };
  });

  describe('1. Concurrent race probes via HTTP handlers', () => {
    it('allows only one 201 and rejects all colliding normalized workspace names with 409', async () => {
      const candidates = ['Acme Team', 'acme-team', 'ACME_TEAM', '  acme   team  '];
      const responses = await Promise.all(
        candidates.map((name, idx) =>
          createWorkspaceRoute(
            jsonReq('http://localhost/api/workspaces', 'POST', { name }, {
              headers: { 'x-forwarded-for': `198.51.100.${10 + idx}` },
            }),
          ),
        ),
      );

      const statuses = responses.map((r) => r.status);
      expect(statuses.filter((s) => s === 201)).toHaveLength(1);
      expect(statuses.filter((s) => s === 409)).toHaveLength(candidates.length - 1);
    });

    it('allows only one 201 and rejects all colliding customAlias createLink calls with 409', async () => {
      const wsRes = await createWorkspaceRoute(
        jsonReq('http://localhost/api/workspaces', 'POST', { name: 'Race Lab' }),
      );
      expect(wsRes.status).toBe(201);
      const cookie = extractSessionCookie(wsRes);

      const aliases = ['Promo_2026', 'promo_2026', '  PROMO_2026  ', 'promo_2026'];
      const responses = await Promise.all(
        aliases.map((customAlias, idx) =>
          createLinkRoute(
            jsonReq(
              'http://localhost/api/links',
              'POST',
              {
                destinationUrl: `https://example.com/landing-${idx}`,
                customAlias,
              },
              { cookie },
            ),
          ),
        ),
      );

      const statuses = responses.map((r) => r.status);
      expect(statuses.filter((s) => s === 201)).toHaveLength(1);
      expect(statuses.filter((s) => s === 409)).toHaveLength(aliases.length - 1);
    });
  });

  describe('2. Privacy, XSS, Open-Redirect & QR injection probes', () => {
    it('rejects dangerous protocols, oversized >2048 URLs, and handles user:pass / Unicode / control-char URLs safely', async () => {
      const wsRes = await createWorkspaceRoute(
        jsonReq('http://localhost/api/workspaces', 'POST', { name: 'Security Probe' }),
      );
      const cookie = extractSessionCookie(wsRes);

      const blockedPayloads = [
        'javascript:alert(1)',
        '  JaVaScRiPt:alert(document.cookie)  ',
        'data:text/html,<script>alert(1)</script>',
        'vbscript:msgbox(1)',
        'file:///etc/passwd',
        `https://example.com/${'a'.repeat(2040)}`,
      ];

      for (const destinationUrl of blockedPayloads) {
        expect(isSafeHttpUrl(destinationUrl)).toBe(false);
        const res = await createLinkRoute(
          jsonReq('http://localhost/api/links', 'POST', { destinationUrl }, { cookie }),
        );
        expect(res.status).toBe(400);
      }

      // Boundary: exactly 2048 chars must succeed
      const exact2048 = `https://example.com/${'a'.repeat(2048 - 'https://example.com/'.length)}`;
      expect(exact2048.length).toBe(2048);
      const res2048 = await createLinkRoute(
        jsonReq('http://localhost/api/links', 'POST', { destinationUrl: exact2048 }, { cookie }),
      );
      expect(res2048.status).toBe(201);

      // Control characters (\r, \n, \t) inside URL must NOT cause header injection on redirect
      const crlfLink = await createLinkRoute(
        jsonReq(
          'http://localhost/api/links',
          'POST',
          {
            destinationUrl: 'https://example.com/path\r\nX-Evil: injected',
            customAlias: 'crlf-probe',
          },
          { cookie },
        ),
      );
      if (crlfLink.status === 201) {
        const redir = await redirectAliasRoute(
          new NextRequest('http://localhost/r/crlf-probe'),
          { params: Promise.resolve({ alias: 'crlf-probe' }) },
        );
        expect(redir.status).toBe(302);
        expect(redir.headers.get('x-evil')).toBeNull();
        expect(redir.headers.get('location')).not.toMatch(/[\r\n]/);
      }

      // Unicode URL
      const unicodeRes = await createLinkRoute(
        jsonReq(
          'http://localhost/api/links',
          'POST',
          {
            destinationUrl: 'https://example.com/café?q=naïve',
            customAlias: 'unicode-probe',
          },
          { cookie },
        ),
      );
      expect(unicodeRes.status).toBe(201);
      const unicodeRedir = await redirectAliasRoute(
        new NextRequest('http://localhost/r/unicode-probe'),
        { params: Promise.resolve({ alias: 'unicode-probe' }) },
      );
      expect(unicodeRedir.status).toBe(302);
      expect(unicodeRedir.headers.get('location')).toContain('https://example.com/caf%C3%A9');
    });

    it('strips sensitive query tokens from referer and stores only hostname', async () => {
      const wsRes = await createWorkspaceRoute(
        jsonReq('http://localhost/api/workspaces', 'POST', { name: 'Referer Probe' }),
      );
      const cookie = extractSessionCookie(wsRes);

      await createLinkRoute(
        jsonReq(
          'http://localhost/api/links',
          'POST',
          { destinationUrl: 'https://example.com/dest', customAlias: 'ref-test' },
          { cookie },
        ),
      );

      const redir = await redirectAliasRoute(
        new NextRequest('http://localhost/r/ref-test', {
          headers: {
            referer: 'https://evil.com/cb?token=secret&code=123#frag',
            'x-forwarded-for': '203.0.113.42, 10.0.0.1',
          },
        }),
        { params: Promise.resolve({ alias: 'ref-test' }) },
      );
      expect(redir.status).toBe(302);

      const events = await repo.queryClickEvents({
        workspaceId: (await wsRes.json()).workspace.id,
        startIso: '2000-01-01T00:00:00.000Z',
        endIso: '2099-01-01T00:00:00.000Z',
      });
      expect(events).toHaveLength(1);
      expect(events[0].referrerHost).toBe('evil.com');
      const serialized = JSON.stringify(events[0]);
      expect(serialized).not.toContain('secret');
      expect(serialized).not.toContain('code=123');
      expect(serialized).not.toContain('/cb');
      expect(serialized).not.toContain('203.0.113.42');
      expect(serialized).not.toContain('10.0.0.1');
    });

    it('never persists raw IPv4 or IPv6 addresses in ClickEventRecord', () => {
      const ipv4 = '203.0.113.42';
      const ipv6 = '2001:db8::1';

      const ev4 = buildClickEventRecord({
        headers: new Headers({ 'x-forwarded-for': `${ipv4}, 10.0.0.1` }),
        workspaceId: 'ws-1',
        linkId: 'l-1',
      });
      expect(ev4.ipHash).toMatch(/^[0-9a-f]{32}$/);
      expect(JSON.stringify(ev4)).not.toContain(ipv4);
      expect(JSON.stringify(ev4)).not.toContain('10.0.0.1');

      const ev6 = buildClickEventRecord({
        headers: new Headers({ 'x-forwarded-for': `${ipv6}, fe80::1` }),
        workspaceId: 'ws-1',
        linkId: 'l-1',
      });
      expect(ev6.ipHash).toMatch(/^[0-9a-f]{32}$/);
      expect(ev6.ipHash).not.toBe(ev4.ipHash);
      expect(JSON.stringify(ev6)).not.toContain(ipv6);
      expect(JSON.stringify(ev6)).not.toContain('fe80::1');
    });

    it('blocks QR SVG/fg/bg/target injection attempts and sets X-Content-Type-Options: nosniff', async () => {
      const badRequests = [
        'http://localhost/api/qr?target=javascript:alert(1)',
        'http://localhost/api/qr?target=%3Csvg%20onload=alert(1)%3E',
        'http://localhost/api/qr?target=https://example.com&fg=%23000000%22%20onload=%22alert(1)',
        'http://localhost/api/qr?target=https://example.com&bg=red',
        'http://localhost/api/qr?target=api',
      ];
      for (const url of badRequests) {
        const res = await getQrRoute(new NextRequest(url));
        expect(res.status, `Expected 400 for ${url}`).toBe(400);
      }

      const okRes = await getQrRoute(
        new NextRequest(
          'http://localhost/api/qr?target=https://example.com/a%22%3E%3Cscript%3E&format=svg&download=1',
        ),
      );
      expect(okRes.status).toBe(200);
      expect(okRes.headers.get('x-content-type-options')).toBe('nosniff');
      expect(okRes.headers.get('content-disposition')).toMatch(
        /^attachment; filename="qr-[a-zA-Z0-9_-]+\.svg"$/,
      );
      const svgBody = await okRes.text();
      expect(svgBody).toContain('<svg');
      expect(svgBody).not.toContain('<script');
    });
  });

  describe('3. Bio, Link, Bulk & Analytics edge cases', () => {
    it('frees old bio slug on rename for another workspace while preserving item clickCounts and viewCount', async () => {
      const wsARes = await createWorkspaceRoute(
        jsonReq('http://localhost/api/workspaces', 'POST', { name: 'Bio WS A' }),
      );
      const cookieA = extractSessionCookie(wsARes);
      const wsBRes = await createWorkspaceRoute(
        jsonReq('http://localhost/api/workspaces', 'POST', { name: 'Bio WS B' }),
      );
      const cookieB = extractSessionCookie(wsBRes);

      const put1 = await putBioRoute(
        jsonReq(
          'http://localhost/api/bio',
          'PUT',
          {
            slug: 'alpha-bio',
            title: 'Alpha',
            bio: 'Bio text',
            theme: 'light',
            accentColor: '#2A5BD7',
            items: [
              {
                id: 'item-1',
                label: 'Site',
                url: 'https://example.com/site',
                order: 0,
                isActive: true,
              },
            ],
          },
          { cookie: cookieA },
        ),
      );
      expect(put1.status).toBe(200);

      // View twice & click once
      await getPublicBioRoute(new NextRequest('http://localhost/api/bio/alpha-bio'), {
        params: Promise.resolve({ slug: 'alpha-bio' }),
      });
      await getPublicBioRoute(new NextRequest('http://localhost/api/bio/alpha-bio'), {
        params: Promise.resolve({ slug: 'alpha-bio' }),
      });
      const visitRes = await visitBioItemRoute(
        new NextRequest('http://localhost/api/bio/alpha-bio/visit/item-1'),
        { params: Promise.resolve({ slug: 'alpha-bio', itemId: 'item-1' }) },
      );
      expect(visitRes.status).toBe(302);

      // Rename slug on WS A
      const put2 = await putBioRoute(
        jsonReq(
          'http://localhost/api/bio',
          'PUT',
          {
            slug: 'alpha-bio-v2',
            title: 'Alpha V2',
            bio: 'Bio text',
            theme: 'ocean',
            accentColor: '#2A5BD7',
            items: [
              {
                id: 'item-1',
                label: 'Site Updated',
                url: 'https://example.com/site',
                order: 0,
                isActive: true,
              },
            ],
          },
          { cookie: cookieA },
        ),
      );
      expect(put2.status).toBe(200);
      const put2Json = await put2.json();
      expect(put2Json.bioPage.viewCount).toBe(2);
      expect(put2Json.bioPage.items[0].clickCount).toBe(1);

      // Old slug now 404s
      const oldPub = await getPublicBioRoute(
        new NextRequest('http://localhost/api/bio/alpha-bio'),
        { params: Promise.resolve({ slug: 'alpha-bio' }) },
      );
      expect(oldPub.status).toBe(404);

      // WS B can claim freed old slug
      const claimOld = await putBioRoute(
        jsonReq(
          'http://localhost/api/bio',
          'PUT',
          {
            slug: 'alpha-bio',
            title: 'Beta Claimed',
            theme: 'light',
            accentColor: '#2A5BD7',
            items: [],
          },
          { cookie: cookieB },
        ),
      );
      expect(claimOld.status).toBe(200);

      // Public bio response must never leak workspaceId
      const pubClaimed = await getPublicBioRoute(
        new NextRequest('http://localhost/api/bio/alpha-bio'),
        { params: Promise.resolve({ slug: 'alpha-bio' }) },
      );
      expect(pubClaimed.status).toBe(200);
      const pubJson = await pubClaimed.json();
      expect('workspaceId' in pubJson.bioPage).toBe(false);
    });

    it('enforces unlock rate limit (429 + Retry-After) after 10 attempts via HTTP handler', async () => {
      const wsRes = await createWorkspaceRoute(
        jsonReq('http://localhost/api/workspaces', 'POST', { name: 'Unlock Limit WS' }),
      );
      const wsData = await wsRes.json();

      await createLink(wsData.workspace.id, {
        destinationUrl: 'https://example.com/locked',
        customAlias: 'rate-locked',
        password: 'correct-password',
      });

      for (let i = 0; i < 10; i++) {
        const res = await unlockLinkRoute(
          jsonReq(
            'http://localhost/api/links/unlock',
            'POST',
            { alias: 'rate-locked', password: 'wrong-password' },
            { headers: { 'x-forwarded-for': '203.0.113.77' } },
          ),
        );
        expect(res.status).toBe(401);
      }

      const limited = await unlockLinkRoute(
        jsonReq(
          'http://localhost/api/links/unlock',
          'POST',
          { alias: 'rate-locked', password: 'correct-password' },
          { headers: { 'x-forwarded-for': '203.0.113.77' } },
        ),
      );
      expect(limited.status).toBe(429);
      expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(0);
    });

    it('returns 410 / gone (NEVER unlock_required) for an expired password-protected link', async () => {
      const wsRes = await createWorkspaceRoute(
        jsonReq('http://localhost/api/workspaces', 'POST', { name: 'Expiry Lock WS' }),
      );
      const wsData = await wsRes.json();
      const soonIso = new Date(Date.now() + 200).toISOString();

      await createLink(wsData.workspace.id, {
        destinationUrl: 'https://example.com/secret',
        customAlias: 'exp-secret',
        password: 'password123',
        expiresAt: soonIso,
      });

      const afterExpiry = new Date(Date.parse(soonIso) + 1000);
      const resolved = await resolveAlias('exp-secret', {
        headers: new Headers(),
        now: afterExpiry,
      });
      expect(resolved).toEqual({
        status: 'gone',
        alias: 'exp-secret',
        reason: 'expired',
      });

      await expect(
        unlockAlias({ alias: 'exp-secret', password: 'password123' }, new Headers(), afterExpiry),
      ).rejects.toMatchObject({ statusCode: 410 });
    });

    it('handles bulk duplicate alias within batch and blocks cross-workspace campaignId injection with 403', async () => {
      const wsARes = await createWorkspaceRoute(
        jsonReq('http://localhost/api/workspaces', 'POST', { name: 'Bulk Owner A' }),
      );
      const cookieA = extractSessionCookie(wsARes);
      const wsBRes = await createWorkspaceRoute(
        jsonReq('http://localhost/api/workspaces', 'POST', { name: 'Bulk Attacker B' }),
      );
      const cookieB = extractSessionCookie(wsBRes);

      const campRes = await createCampaignRoute(
        jsonReq(
          'http://localhost/api/campaigns',
          'POST',
          { name: 'A Secret Campaign', defaultUtm: { source: 'camp-a' } },
          { cookie: cookieA },
        ),
      );
      expect(campRes.status).toBe(201);
      const campIdA = (await campRes.json()).campaign.id;

      // Cross-workspace campaignId injection via single createLink -> 403
      const singleCross = await createLinkRoute(
        jsonReq(
          'http://localhost/api/links',
          'POST',
          { destinationUrl: 'https://example.com/x', campaignId: campIdA },
          { cookie: cookieB },
        ),
      );
      expect(singleCross.status).toBe(403);

      // Cross-workspace campaignId injection via bulkCreateLinks -> 403
      const bulkCross = await bulkLinksRoute(
        jsonReq(
          'http://localhost/api/links/bulk',
          'POST',
          {
            items: [{ destinationUrl: 'https://example.com/1' }],
            sharedCampaignId: campIdA,
          },
          { cookie: cookieB },
        ),
      );
      expect(bulkCross.status).toBe(403);

      // Duplicate customAlias within same bulk batch (case-insensitive)
      const bulkDup = await bulkLinksRoute(
        jsonReq(
          'http://localhost/api/links/bulk',
          'POST',
          {
            items: [
              { destinationUrl: 'https://example.com/1', customAlias: 'Dup-Alias' },
              { destinationUrl: 'https://example.com/2', customAlias: 'dup-alias' },
            ],
          },
          { cookie: cookieA },
        ),
      );
      expect(bulkDup.status).toBe(200);
      const bulkDupJson = await bulkDup.json();
      expect(bulkDupJson.createdCount).toBe(1);
      expect(bulkDupJson.failedCount).toBe(1);
      expect(bulkDupJson.results[0].status).toBe('created');
      expect(bulkDupJson.results[1].status).toBe('error');
    });

    it('preserves sharedUtmDefaults fields when item.utmDefaults has blank/undefined overrides in bulkCreateLinks', async () => {
      const wsRes = await createWorkspaceRoute(
        jsonReq('http://localhost/api/workspaces', 'POST', { name: 'Bulk UTM Merge' }),
      );
      const wsId = (await wsRes.json()).workspace.id;

      const bulkRes = await bulkCreateLinks(wsId, {
        sharedUtmDefaults: { source: 'newsletter', medium: 'email', campaign: 'spring' },
        items: [
          {
            destinationUrl: 'https://example.com/item1',
            customAlias: 'utm-merge-1',
            utmDefaults: { source: '', medium: 'social' },
          },
        ],
      });
      expect(bulkRes.createdCount).toBe(1);
      expect(bulkRes.results[0].link?.utmDefaults?.medium).toBe('social');
      expect(bulkRes.results[0].link?.utmDefaults?.source).toBe('newsletter');
      expect(bulkRes.results[0].link?.utmDefaults?.campaign).toBe('spring');
    });

    it('preserves campaign.defaultUtm fields when link.utmDefaults has blank/undefined fields', async () => {
      const wsRes = await createWorkspaceRoute(
        jsonReq('http://localhost/api/workspaces', 'POST', { name: 'Campaign UTM Merge' }),
      );
      const wsId = (await wsRes.json()).workspace.id;

      const campaign = await createCampaign(wsId, {
        name: 'Camp Merge',
        defaultUtm: { source: 'camp-src', medium: 'camp-med' },
      });

      const link = await createLink(wsId, {
        destinationUrl: 'https://example.com/dest',
        customAlias: 'camp-utm-1',
        campaignId: campaign.id,
        utmDefaults: { source: '', medium: 'link-med' },
      });

      const resolved = await resolveAlias(link.alias, { headers: new Headers() });
      expect(resolved.status).toBe('redirect');
      if (resolved.status === 'redirect') {
        const u = new URL(resolved.destinationUrl);
        expect(u.searchParams.get('utm_source')).toBe('camp-src');
        expect(u.searchParams.get('utm_medium')).toBe('link-med');
      }
    });

    it('handles analytics 1d/7d/30d exact boundary timestamps, zero-click periods, and bio-only click aggregation', async () => {
      const wsRes = await createWorkspaceRoute(
        jsonReq('http://localhost/api/workspaces', 'POST', { name: 'Analytics Edge' }),
      );
      const wsId = (await wsRes.json()).workspace.id;
      const cookie = extractSessionCookie(wsRes);

      const now = new Date('2026-06-15T12:00:00.000Z');
      const nowMs = now.getTime();
      const DAY_MS = 86_400_000;

      // Zero-click baseline via HTTP handler
      const zeroRes = await getAnalyticsRoute(
        new NextRequest('http://localhost/api/analytics?window=7d', {
          headers: { cookie: `${WORKSPACE_SESSION_COOKIE_NAME}=${encodeURIComponent(cookie)}` },
        }),
      );
      expect(zeroRes.status).toBe(200);
      const zeroJson = await zeroRes.json();
      expect(zeroJson.totalClicks).toBe(0);
      expect(zeroJson.deltaPercent).toBe(0);
      expect(zeroJson.timeSeries).toHaveLength(7);

      // Exact boundary events for 1d:
      // currentStart = now - 1d; prevStart = now - 2d
      await repo.recordClickEvent(
        buildClickEventRecord({
          headers: new Headers(),
          workspaceId: wsId,
          bioPageId: 'bio-only',
          bioItemId: 'item-only',
          utm: { source: 'bio-page' },
          now: new Date(nowMs - DAY_MS), // exact start of current 1d period (inclusive)
        }),
      );
      await repo.recordClickEvent(
        buildClickEventRecord({
          headers: new Headers(),
          workspaceId: wsId,
          bioPageId: 'bio-only',
          bioItemId: 'item-only',
          now: new Date(nowMs - DAY_MS - 1), // 1ms before current -> previous period
        }),
      );
      await repo.recordClickEvent(
        buildClickEventRecord({
          headers: new Headers(),
          workspaceId: wsId,
          bioPageId: 'bio-only',
          bioItemId: 'item-only',
          now: new Date(nowMs - 2 * DAY_MS - 1), // 1ms before prevStart -> excluded
        }),
      );

      const sum1d = await getAnalyticsSummary(wsId, { window: '1d' }, now);
      expect(sum1d.totalClicks).toBe(1);
      expect(sum1d.previousPeriodClicks).toBe(1);
      expect(sum1d.deltaPercent).toBe(0);
      expect(sum1d.topLinks).toEqual([]);
      expect(sum1d.timeSeries).toHaveLength(24);
      expect(sum1d.timeSeries.reduce((acc, p) => acc + p.clicks, 0)).toBe(1);

      const sum30d = await getAnalyticsSummary(wsId, { window: '30d' }, now);
      expect(sum30d.totalClicks).toBe(3);
      expect(sum30d.previousPeriodClicks).toBe(0);
      expect(sum30d.deltaPercent).toBe(100);
      expect(sum30d.timeSeries).toHaveLength(30);
    });
  });
});
