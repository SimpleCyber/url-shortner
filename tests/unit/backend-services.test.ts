import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  MemoryRepository,
  resetRepositoryForTesting,
  setRepositoryForTesting,
} from '@/backend/repositories';
import {
  computeDeltaPercent,
  getAnalyticsSummary,
} from '@/backend/services/analytics-service';
import {
  getPublicBioPageBySlug,
  upsertWorkspaceBioPage,
  visitBioItem,
} from '@/backend/services/bio-service';
import { createCampaign } from '@/backend/services/campaign-service';
import {
  ConflictError,
  ForbiddenError,
  GoneError,
  NotFoundError,
  RateLimitError,
  UnauthorizedError,
  ValidationError,
} from '@/backend/services/errors';
import {
  bulkCreateLinks,
  createLink,
  resolveAlias,
  unlockAlias,
} from '@/backend/services/link-service';
import { generateQrCode } from '@/backend/services/qr-service';
import {
  checkRateLimit,
  enforceRateLimit,
  extractClientIp,
  hashPassword,
  hashVisitorIp,
  resetRateLimiterForTesting,
  signWorkspaceSession,
  verifyPassword,
  verifyWorkspaceSession,
} from '@/backend/services/security';
import {
  buildClickEventRecord,
  extractCoarseGeo,
  mergeUtmAndBuildDestination,
  parseUserAgent,
  sanitizeReferrer,
} from '@/backend/services/telemetry';
import {
  createWorkspace,
  enterWorkspace,
  getCurrentWorkspace,
  requireWorkspaceSession,
} from '@/backend/services/workspace-service';
import { AUTO_ALIAS_REGEX, WORKSPACE_SESSION_MAX_AGE_SECONDS } from '@/shared/constants';

describe('backend unit tests', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.APP_STORAGE_DRIVER = 'memory';
    process.env.IP_HASH_SALT = 'unit-test-salt-12345';
    process.env.WORKSPACE_SESSION_SECRET = 'unit-test-session-secret-12345';
    resetRateLimiterForTesting();
    setRepositoryForTesting(new MemoryRepository());
  });

  afterEach(() => {
    resetRepositoryForTesting();
    resetRateLimiterForTesting();
    process.env = { ...originalEnv };
  });

  describe('security.ts', () => {
    it('hashes and verifies passwords with scrypt and random salt', () => {
      const h1 = hashPassword('correct-horse-battery');
      const h2 = hashPassword('correct-horse-battery');

      expect(h1).toMatch(/^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
      expect(h1).not.toBe(h2);
      expect(verifyPassword('correct-horse-battery', h1)).toBe(true);
      expect(verifyPassword('wrong-password', h1)).toBe(false);
      expect(verifyPassword('correct-horse-battery', 'invalid-hash')).toBe(false);
      expect(verifyPassword('', h1)).toBe(false);
    });

    it('extracts first-hop client IP and hashes visitor IP without leaking raw IP', () => {
      const headers = new Headers({
        'x-forwarded-for': ' 198.51.100.42 , 10.0.0.5 ',
        'x-real-ip': '203.0.113.1',
      });
      const extracted = extractClientIp(headers);
      expect(extracted).toBe('198.51.100.42');

      const fallbackHeaders = { 'x-real-ip': '203.0.113.9' };
      expect(extractClientIp(fallbackHeaders)).toBe('203.0.113.9');
      expect(extractClientIp({})).toBeNull();

      const hashed = hashVisitorIp(extracted);
      expect(hashed).toMatch(/^[0-9a-f]{32}$/);
      expect(hashed).toBe(hashVisitorIp('198.51.100.42'));
      expect(hashed).not.toContain('198.51.100.42');
      expect(hashVisitorIp(null)).toBe('anonymous');
      expect(hashVisitorIp('   ')).toBe('anonymous');
    });

    it('signs and verifies workspace session tokens and rejects tampering or expiry', () => {
      const nowMs = Date.UTC(2026, 5, 1, 12, 0, 0);
      const token = signWorkspaceSession({
        workspaceId: 'ws-123',
        normalizedName: 'growth-team',
        iat: nowMs,
      });

      const verified = verifyWorkspaceSession(token, nowMs + 1000);
      expect(verified).toEqual({
        workspaceId: 'ws-123',
        normalizedName: 'growth-team',
        iat: nowMs,
      });

      const [payloadPart, sigPart] = token.split('.');
      const tamperedPayload = Buffer.from(
        JSON.stringify({ workspaceId: 'ws-999', normalizedName: 'evil', iat: nowMs }),
      ).toString('base64url');
      expect(verifyWorkspaceSession(`${tamperedPayload}.${sigPart}`, nowMs)).toBeNull();
      expect(
        verifyWorkspaceSession(`${payloadPart}.${sigPart.slice(0, -1)}X`, nowMs),
      ).toBeNull();
      expect(verifyWorkspaceSession('malformed', nowMs)).toBeNull();

      const expiredMs = nowMs + (WORKSPACE_SESSION_MAX_AGE_SECONDS + 10) * 1000;
      expect(verifyWorkspaceSession(token, expiredMs)).toBeNull();
    });

    it('enforces sliding-window rate limits and resets as the window advances', () => {
      const t0 = 1_700_000_000_000;
      expect(
        checkRateLimit({ key: 'k1', limit: 2, windowMs: 60_000, nowMs: t0 }).allowed,
      ).toBe(true);
      expect(
        checkRateLimit({ key: 'k1', limit: 2, windowMs: 60_000, nowMs: t0 + 1000 }).allowed,
      ).toBe(true);

      const third = checkRateLimit({ key: 'k1', limit: 2, windowMs: 60_000, nowMs: t0 + 2000 });
      expect(third.allowed).toBe(false);
      expect(third.retryAfterSeconds).toBeGreaterThan(0);

      expect(() =>
        enforceRateLimit({ key: 'k1', limit: 2, windowMs: 60_000, nowMs: t0 + 3000 }),
      ).toThrow(RateLimitError);

      // Once t0 slides out of the 60s window, request is allowed again
      expect(
        checkRateLimit({ key: 'k1', limit: 2, windowMs: 60_000, nowMs: t0 + 60_001 }).allowed,
      ).toBe(true);
    });
  });

  describe('telemetry.ts', () => {
    it('parses desktop, mobile, tablet, bot, and unknown user agents accurately', () => {
      expect(
        parseUserAgent(
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        ),
      ).toEqual({ device: 'desktop', os: 'Windows', browser: 'Chrome' });

      expect(
        parseUserAgent(
          'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
        ),
      ).toEqual({ device: 'mobile', os: 'iOS', browser: 'Safari' });

      expect(
        parseUserAgent(
          'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/604.1',
        ),
      ).toEqual({ device: 'tablet', os: 'iOS', browser: 'Safari' });

      expect(
        parseUserAgent(
          'Mozilla/5.0 (Linux; Android 14; Pixel Tablet) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
        ),
      ).toEqual({ device: 'tablet', os: 'Android', browser: 'Chrome' });

      expect(parseUserAgent('curl/8.5.0')).toEqual({
        device: 'bot',
        os: 'Other',
        browser: 'Bot/CLI',
      });

      expect(
        parseUserAgent('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'),
      ).toEqual({ device: 'bot', os: 'Other', browser: 'Bot/CLI' });

      expect(parseUserAgent('')).toEqual({
        device: 'unknown',
        os: 'Other',
        browser: 'Other',
      });
    });

    it('sanitizes referrers by stripping paths/queries and normalizing to hostname or direct', () => {
      expect(sanitizeReferrer(null)).toBe('direct');
      expect(sanitizeReferrer('')).toBe('direct');
      expect(sanitizeReferrer('not-a-url')).toBe('direct');
      expect(sanitizeReferrer('javascript:alert(1)')).toBe('direct');
      expect(
        sanitizeReferrer('https://News.YCombinator.com/item?id=1&token=secret_token'),
      ).toBe('news.ycombinator.com');
    });

    it('extracts coarse geo country codes and falls back to Unknown', () => {
      expect(extractCoarseGeo({ 'x-vercel-ip-country': 'us' })).toEqual({ country: 'US' });
      expect(extractCoarseGeo({ 'cf-ipcountry': 'gb' })).toEqual({ country: 'GB' });
      expect(extractCoarseGeo({ 'x-country-code': 'de' })).toEqual({ country: 'DE' });
      expect(extractCoarseGeo({ 'cf-ipcountry': 'XX' })).toEqual({ country: 'Unknown' });
      expect(extractCoarseGeo({ 'cf-ipcountry': 'INVALID' })).toEqual({ country: 'Unknown' });
      expect(extractCoarseGeo({})).toEqual({ country: 'Unknown' });
    });

    it('merges default UTMs and inbound query UTMs onto destination URLs', () => {
      const { finalUrl, capturedUtm } = mergeUtmAndBuildDestination(
        'https://example.com/landing?ref=home&utm_term=existing_term',
        { source: 'newsletter', medium: 'email', campaign: 'spring' },
        new URLSearchParams('utm_source=override_social&utm_content=hero_cta'),
      );

      const parsed = new URL(finalUrl);
      expect(parsed.searchParams.get('ref')).toBe('home');
      expect(parsed.searchParams.get('utm_source')).toBe('override_social');
      expect(parsed.searchParams.get('utm_medium')).toBe('email');
      expect(parsed.searchParams.get('utm_campaign')).toBe('spring');
      expect(parsed.searchParams.get('utm_term')).toBe('existing_term');
      expect(parsed.searchParams.get('utm_content')).toBe('hero_cta');
      expect(capturedUtm).toEqual({
        source: 'override_social',
        medium: 'email',
        campaign: 'spring',
        term: 'existing_term',
        content: 'hero_cta',
      });
    });

    it('builds ClickEventRecord without ever persisting raw IP addresses', () => {
      const rawIp = '198.51.100.222';
      const record = buildClickEventRecord({
        headers: new Headers({
          'x-forwarded-for': `${rawIp}, 10.0.0.1`,
          'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) Firefox/126.0',
          referer: 'https://t.co/abc?secret=1',
          'cf-ipcountry': 'CA',
        }),
        workspaceId: 'ws-1',
        linkId: 'link-1',
        alias: 'my-alias',
        utm: { source: 'twitter' },
      });

      expect(record.ipHash).toMatch(/^[0-9a-f]{32}$/);
      expect(record.referrerHost).toBe('t.co');
      expect(record.device).toBe('desktop');
      expect(record.os).toBe('macOS');
      expect(record.browser).toBe('Firefox');
      expect(record.coarseGeo).toEqual({ country: 'CA' });
      expect(JSON.stringify(record)).not.toContain(rawIp);
      expect(JSON.stringify(record)).not.toContain('10.0.0.1');
    });
  });

  describe('qr-service.ts', () => {
    it('generates SVG and PNG QR codes and expands aliases to {origin}/r/{alias}', async () => {
      const svgRes = await generateQrCode(
        { target: 'My_Alias', format: 'svg', fg: '#111827', bg: '#FFFFFF', size: 256 },
        'https://short.example.com',
      );
      expect(svgRes.format).toBe('svg');
      expect(svgRes.contentType).toBe('image/svg+xml; charset=utf-8');
      expect(svgRes.resolvedTarget).toBe('https://short.example.com/r/my_alias');
      expect(typeof svgRes.body).toBe('string');
      expect(String(svgRes.body)).toContain('<svg');

      const pngRes = await generateQrCode({
        target: 'https://example.com/docs',
        format: 'png',
        size: 192,
        download: '1',
      });
      expect(pngRes.format).toBe('png');
      expect(pngRes.contentType).toBe('image/png');
      expect(pngRes.download).toBe(true);
      expect(pngRes.filename).toMatch(/^qr-example-com-docs\.png$/);
      expect(Buffer.isBuffer(pngRes.body)).toBe(true);
      const buf = pngRes.body as Buffer;
      // PNG signature: 89 50 4E 47
      expect(buf.subarray(0, 4).toString('hex')).toBe('89504e47');
    });

    it('rejects unsafe protocols, reserved aliases, and invalid hex colors', async () => {
      await expect(
        generateQrCode({ target: 'javascript:alert(1)' }),
      ).rejects.toBeInstanceOf(ValidationError);
      await expect(generateQrCode({ target: 'api' })).rejects.toBeInstanceOf(
        ValidationError,
      );
      await expect(
        generateQrCode({ target: 'https://example.com', fg: 'not-hex' }),
      ).rejects.toBeInstanceOf(ValidationError);
    });
  });

  describe('analytics-service.ts', () => {
    it('computes delta percentages accurately for zero and non-zero baselines', () => {
      expect(computeDeltaPercent(0, 0)).toBe(0);
      expect(computeDeltaPercent(5, 0)).toBe(100);
      expect(computeDeltaPercent(15, 10)).toBe(50);
      expect(computeDeltaPercent(5, 10)).toBe(-50);
    });

    it('zero-fills 1d/7d/30d time series buckets and excludes bio-only clicks from topLinks', async () => {
      const repo = new MemoryRepository();
      setRepositoryForTesting(repo);

      const { workspace } = await createWorkspace({ name: 'Analytics WS' });
      const link = await createLink(workspace.id, {
        destinationUrl: 'https://example.com/product',
        customAlias: 'prod-page',
      });
      const campaign = await createCampaign(workspace.id, {
        name: 'Launch Campaign',
        defaultUtm: { source: 'blog' },
      });

      const now = new Date('2026-06-15T15:30:00.000Z');
      // 2 clicks in current period: 1 short link click, 1 bio-only click (no linkId)
      await repo.recordClickEvent(
        buildClickEventRecord({
          headers: new Headers({ 'user-agent': 'curl/8.0', 'cf-ipcountry': 'US' }),
          workspaceId: workspace.id,
          linkId: link.id,
          alias: link.alias,
          campaignId: campaign.id,
          utm: { source: 'blog', campaign: 'launch' },
          now: new Date('2026-06-15T14:15:00.000Z'),
        }),
      );
      await repo.recordClickEvent(
        buildClickEventRecord({
          headers: new Headers({
            'user-agent': 'Mozilla/5.0 (Windows NT 10.0) Chrome/125.0',
            referer: 'https://google.com/search?q=test',
          }),
          workspaceId: workspace.id,
          bioPageId: 'bio-1',
          bioItemId: 'item-1',
          utm: { source: 'bio' },
          now: new Date('2026-06-15T15:05:00.000Z'),
        }),
      );
      // 1 click in previous 1d period
      await repo.recordClickEvent(
        buildClickEventRecord({
          headers: new Headers({}),
          workspaceId: workspace.id,
          linkId: link.id,
          alias: link.alias,
          now: new Date('2026-06-14T10:00:00.000Z'),
        }),
      );

      const summary1d = await getAnalyticsSummary(workspace.id, { window: '1d' }, now);
      expect(summary1d.timeSeries).toHaveLength(24);
      expect(summary1d.totalClicks).toBe(2);
      expect(summary1d.previousPeriodClicks).toBe(1);
      expect(summary1d.deltaPercent).toBe(100);
      expect(summary1d.topLinks).toEqual([
        {
          linkId: link.id,
          alias: 'prod-page',
          destinationUrl: 'https://example.com/product',
          clicks: 1,
        },
      ]);
      expect(summary1d.topCampaigns).toEqual([
        {
          campaignId: campaign.id,
          name: 'Launch Campaign',
          clicks: 1,
        },
      ]);

      const summary7d = await getAnalyticsSummary(workspace.id, { window: '7d' }, now);
      expect(summary7d.timeSeries).toHaveLength(7);
      expect(summary7d.totalClicks).toBe(3);

      const summary30d = await getAnalyticsSummary(workspace.id, { window: '30d' }, now);
      expect(summary30d.timeSeries).toHaveLength(30);
      expect(summary30d.totalClicks).toBe(3);
    });
  });

  describe('workspace, link, and bio services with MemoryRepository', () => {
    it('creates, enters, and validates workspaces with duplicate rejection', async () => {
      const created = await createWorkspace({ name: 'Growth Ops' });
      expect(created.workspace.normalizedName).toBe('growth-ops');

      await expect(createWorkspace({ name: 'growth-ops' })).rejects.toBeInstanceOf(
        ConflictError,
      );

      const entered = await enterWorkspace({ name: '  GROWTH OPS ' });
      expect(entered.workspace.id).toBe(created.workspace.id);

      await expect(enterWorkspace({ name: 'missing-ws' })).rejects.toBeInstanceOf(
        NotFoundError,
      );

      const current = await getCurrentWorkspace(entered.sessionToken);
      expect(current.workspace?.id).toBe(created.workspace.id);
      expect(current.isStale).toBe(false);

      const reqWs = await requireWorkspaceSession(entered.sessionToken);
      expect(reqWs.id).toBe(created.workspace.id);

      await expect(requireWorkspaceSession(null)).rejects.toBeInstanceOf(UnauthorizedError);
    });

    it('handles bulk creation, password unlock, expiration 410, and raw-IP-free telemetry', async () => {
      const { workspace } = await createWorkspace({ name: 'Links Lab' });

      const autoLink = await createLink(workspace.id, {
        destinationUrl: 'https://example.com/auto',
      });
      expect(AUTO_ALIAS_REGEX.test(autoLink.alias)).toBe(true);
      expect(autoLink.hasPassword).toBe(false);

      const bulkRes = await bulkCreateLinks(workspace.id, {
        items: [
          { destinationUrl: 'https://example.com/1', customAlias: 'batch-one' },
          { destinationUrl: 'https://example.com/2', customAlias: 'batch-one' },
          { destinationUrl: 'https://example.com/3' },
        ],
      });
      expect(bulkRes.createdCount).toBe(2);
      expect(bulkRes.failedCount).toBe(1);
      expect(bulkRes.results[0].status).toBe('created');
      expect(bulkRes.results[1].status).toBe('error');
      expect(bulkRes.results[2].status).toBe('created');

      const futureIso = new Date(Date.now() + 60_000).toISOString();
      const protectedLink = await createLink(workspace.id, {
        destinationUrl: 'https://example.com/vault',
        customAlias: 'Vault_Key',
        password: 'secret-pass',
        expiresAt: futureIso,
      });
      expect(protectedLink.alias).toBe('vault_key');
      expect(protectedLink.hasPassword).toBe(true);
      expect('passwordHash' in protectedLink).toBe(false);

      const lockedRes = await resolveAlias('VAULT_KEY', {
        headers: new Headers({ 'x-forwarded-for': '203.0.113.50' }),
      });
      expect(lockedRes).toEqual({ status: 'unlock_required', alias: 'vault_key' });

      await expect(
        unlockAlias(
          { alias: 'vault_key', password: 'wrong' },
          new Headers({ 'x-forwarded-for': '203.0.113.50' }),
        ),
      ).rejects.toBeInstanceOf(UnauthorizedError);

      const unlocked = await unlockAlias(
        { alias: 'vault_key', password: 'secret-pass' },
        new Headers({ 'x-forwarded-for': '203.0.113.50', 'cf-ipcountry': 'FR' }),
      );
      expect(unlocked.destinationUrl).toBe('https://example.com/vault');
      expect(JSON.stringify(unlocked.event)).not.toContain('203.0.113.50');

      const afterExpiry = new Date(Date.parse(futureIso) + 5000);
      const goneRes = await resolveAlias('vault_key', {
        headers: new Headers(),
        now: afterExpiry,
      });
      expect(goneRes).toEqual({
        status: 'gone',
        alias: 'vault_key',
        reason: 'expired',
      });

      await expect(
        unlockAlias(
          { alias: 'vault_key', password: 'secret-pass' },
          new Headers(),
          afterExpiry,
        ),
      ).rejects.toBeInstanceOf(GoneError);
    });

    it('manages bio pages, preserves click counts across updates, and tracks visits', async () => {
      const { workspace: wsA } = await createWorkspace({ name: 'Bio Creator A' });
      const { workspace: wsB } = await createWorkspace({ name: 'Bio Creator B' });

      const shortLink = await createLink(wsA.id, {
        destinationUrl: 'https://example.com/shop',
        customAlias: 'shop-a',
      });

      const bio = await upsertWorkspaceBioPage(wsA.id, {
        slug: 'creator-a',
        title: 'Creator A',
        bio: 'All my links',
        theme: 'ocean',
        accentColor: '#2A5BD7',
        items: [
          {
            id: 'item-shop',
            label: 'Shop',
            url: 'https://example.com/shop',
            linkId: shortLink.id,
            order: 0,
            isActive: true,
          },
        ],
      });
      expect(bio.slug).toBe('creator-a');

      await expect(
        upsertWorkspaceBioPage(wsB.id, {
          slug: 'creator-a',
          title: 'Steal Slug',
          theme: 'light',
          accentColor: '#2A5BD7',
          items: [],
        }),
      ).rejects.toBeInstanceOf(ConflictError);

      await expect(
        upsertWorkspaceBioPage(wsB.id, {
          slug: 'creator-b',
          title: 'Cross Link',
          theme: 'light',
          accentColor: '#2A5BD7',
          items: [
            {
              label: 'Stolen',
              url: 'https://example.com',
              linkId: shortLink.id,
              order: 0,
              isActive: true,
            },
          ],
        }),
      ).rejects.toBeInstanceOf(ForbiddenError);

      const pub = await getPublicBioPageBySlug('creator-a');
      expect(pub.viewCount).toBe(1);

      const visit = await visitBioItem('creator-a', 'item-shop', {
        headers: new Headers({ 'x-forwarded-for': '192.0.2.99' }),
      });
      expect(visit.destinationUrl).toBe('https://example.com/shop');
      expect(JSON.stringify(visit.event)).not.toContain('192.0.2.99');

      // Updating bio preserves viewCount and item clickCount
      const updatedBio = await upsertWorkspaceBioPage(wsA.id, {
        slug: 'creator-a-renamed',
        title: 'Creator A Updated',
        bio: 'Updated bio',
        theme: 'sunset',
        accentColor: '#EE6123',
        items: [
          {
            id: 'item-shop',
            label: 'Shop Now',
            url: 'https://example.com/shop',
            linkId: shortLink.id,
            order: 0,
            isActive: true,
          },
        ],
      });
      expect(updatedBio.viewCount).toBe(1);
      expect(updatedBio.items[0].clickCount).toBe(1);

      // Old slug is freed for wsB
      const wsBBio = await upsertWorkspaceBioPage(wsB.id, {
        slug: 'creator-a',
        title: 'Now Free',
        theme: 'light',
        accentColor: '#2A5BD7',
        items: [],
      });
      expect(wsBBio.slug).toBe('creator-a');
    });
  });
});
