import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getFirestoreAdmin } from '@/backend/db/firestore-admin';
import {
  FirestoreAdminRepository,
  resetRepositoryForTesting,
  setRepositoryForTesting,
} from '@/backend/repositories';
import { getAnalyticsSummary } from '@/backend/services/analytics-service';
import {
  getPublicBioPageBySlug,
  upsertWorkspaceBioPage,
  visitBioItem,
} from '@/backend/services/bio-service';
import {
  createCampaign,
  deleteCampaign,
  getCampaign,
  updateCampaign,
} from '@/backend/services/campaign-service';
import {
  ConflictError,
  ForbiddenError,
  GoneError,
  NotFoundError,
  UnauthorizedError,
} from '@/backend/services/errors';
import {
  bulkCreateLinks,
  createLink,
  deleteLink,
  getLink,
  resolveAlias,
  unlockAlias,
  updateLink,
} from '@/backend/services/link-service';
import { generateQrCode } from '@/backend/services/qr-service';
import { resetRateLimiterForTesting } from '@/backend/services/security';
import {
  createWorkspace,
  enterWorkspace,
} from '@/backend/services/workspace-service';
import { AUTO_ALIAS_REGEX } from '@/shared/constants';

const PROJECT_ID = 'demo-url-shortner';

async function clearFirestoreEmulator(): Promise<void> {
  const host = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
  const res = await fetch(
    `http://${host}/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
  if (!res.ok) {
    throw new Error(`Failed to clear Firestore emulator: ${res.status} ${res.statusText}`);
  }
}

describe('backend services integration (Firestore Emulator)', () => {
  const originalEnv = { ...process.env };

  beforeAll(() => {
    process.env.APP_STORAGE_DRIVER = 'firestore';
    process.env.FIREBASE_PROJECT_ID = PROJECT_ID;
    process.env.IP_HASH_SALT = 'emulator-integration-ip-salt';
    process.env.WORKSPACE_SESSION_SECRET = 'emulator-integration-session-secret';
    if (!process.env.FIRESTORE_EMULATOR_HOST) {
      process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
    }
    setRepositoryForTesting(new FirestoreAdminRepository(getFirestoreAdmin()));
  });

  beforeEach(async () => {
    resetRateLimiterForTesting();
    await clearFirestoreEmulator();
  });

  afterAll(() => {
    resetRepositoryForTesting();
    resetRateLimiterForTesting();
    process.env = { ...originalEnv };
  });

  it('creates unique workspaces, rejects 409 duplicates, and enters by name alone', async () => {
    const created = await createWorkspace({ name: 'Acme Launch' });
    expect(created.workspace.normalizedName).toBe('acme-launch');
    expect(created.sessionToken).toBeTruthy();

    await expect(createWorkspace({ name: 'acme---launch' })).rejects.toBeInstanceOf(
      ConflictError,
    );

    const entered = await enterWorkspace({ name: '  ACME LAUNCH  ' });
    expect(entered.workspace.id).toBe(created.workspace.id);

    await expect(enterWorkspace({ name: 'nonexistent-workspace' })).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('handles links, expiration 410, password protection 401/200, bulk batch, and cross-workspace campaign isolation', async () => {
    const { workspace: wsA } = await createWorkspace({ name: 'Workspace Alpha' });
    const { workspace: wsB } = await createWorkspace({ name: 'Workspace Beta' });

    const campA = await createCampaign(wsA.id, {
      name: 'Alpha Campaign',
      defaultUtm: { source: 'newsletter', campaign: 'alpha' },
    });
    const campB = await createCampaign(wsB.id, {
      name: 'Beta Campaign',
      defaultUtm: { source: 'beta' },
    });

    // Cross-workspace campaignId must be rejected
    await expect(
      createLink(wsA.id, {
        destinationUrl: 'https://example.com/cross',
        campaignId: campB.id,
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);

    // Auto-generated alias
    const autoLink = await createLink(wsA.id, {
      destinationUrl: 'https://example.com/auto',
      campaignId: campA.id,
    });
    expect(AUTO_ALIAS_REGEX.test(autoLink.alias)).toBe(true);

    // Custom alias + password + expiration
    const expiresAt = new Date(Date.now() + 60_000).toISOString();
    const secretLink = await createLink(wsA.id, {
      destinationUrl: 'https://example.com/secret',
      customAlias: 'Secret-Docs',
      password: 'vault-password',
      expiresAt,
      campaignId: campA.id,
    });
    expect(secretLink.alias).toBe('secret-docs');
    expect(secretLink.hasPassword).toBe(true);
    expect('passwordHash' in secretLink).toBe(false);

    // Password-protected redirect never leaks destinationUrl
    const locked = await resolveAlias('SECRET-DOCS', { headers: new Headers() });
    expect(locked).toEqual({ status: 'unlock_required', alias: 'secret-docs' });

    // Wrong password -> 401
    await expect(
      unlockAlias(
        { alias: 'secret-docs', password: 'wrong-password' },
        new Headers({ 'x-forwarded-for': '203.0.113.10' }),
      ),
    ).rejects.toBeInstanceOf(UnauthorizedError);

    // Correct password -> 200 destinationUrl + telemetry
    const unlocked = await unlockAlias(
      { alias: 'secret-docs', password: 'vault-password' },
      new Headers({ 'x-forwarded-for': '203.0.113.10', 'cf-ipcountry': 'US' }),
    );
    const unlockedUrl = new URL(unlocked.destinationUrl);
    expect(unlockedUrl.origin + unlockedUrl.pathname).toBe('https://example.com/secret');
    expect(unlockedUrl.searchParams.get('utm_source')).toBe('newsletter');

    // After expiration -> 410 Gone
    const afterExpiry = new Date(Date.parse(expiresAt) + 10_000);
    const gone = await resolveAlias('secret-docs', {
      headers: new Headers(),
      now: afterExpiry,
    });
    expect(gone).toEqual({ status: 'gone', alias: 'secret-docs', reason: 'expired' });
    await expect(
      unlockAlias(
        { alias: 'secret-docs', password: 'vault-password' },
        new Headers(),
        afterExpiry,
      ),
    ).rejects.toBeInstanceOf(GoneError);

    // Bulk batch partial success & deterministic duplicate failure
    const bulk = await bulkCreateLinks(wsA.id, {
      sharedCampaignId: campA.id,
      items: [
        { destinationUrl: 'https://example.com/b1', customAlias: 'bulk-one' },
        { destinationUrl: 'https://example.com/b2', customAlias: 'bulk-one' },
        { destinationUrl: 'https://example.com/b3' },
      ],
    });
    expect(bulk.createdCount).toBe(2);
    expect(bulk.failedCount).toBe(1);
    expect(bulk.results[1].status).toBe('error');

    const refreshedCampA = await getCampaign(wsA.id, campA.id);
    expect(refreshedCampA.linkCount).toBe(4);
    expect(refreshedCampA.clickCount).toBe(1);

    // QR generation for created alias
    const qr = await generateQrCode(
      { target: 'bulk-one', format: 'svg' },
      'https://sho.rt',
    );
    expect(qr.resolvedTarget).toBe('https://sho.rt/r/bulk-one');
    expect(String(qr.body)).toContain('<svg');
  });

  it('persists privacy-safe clickEvents without raw IPs and aggregates 1d/7d/30d analytics', async () => {
    const { workspace } = await createWorkspace({ name: 'Telemetry Corp' });
    const campaign = await createCampaign(workspace.id, {
      name: 'Spring Promo',
      defaultUtm: { source: 'email', campaign: 'spring' },
    });
    const link = await createLink(workspace.id, {
      destinationUrl: 'https://example.com/offer',
      customAlias: 'spring-offer',
      campaignId: campaign.id,
    });

    const rawIp = '198.51.100.77';
    const proxyIp = '10.20.30.40';
    const now = new Date('2026-06-15T12:00:00.000Z');

    const resolved = await resolveAlias('spring-offer', {
      headers: new Headers({
        'x-forwarded-for': `${rawIp}, ${proxyIp}`,
        'user-agent':
          'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1',
        referer: 'https://news.ycombinator.com/item?id=999&auth=secret123',
        'cf-ipcountry': 'GB',
      }),
      inboundQuery: new URLSearchParams('utm_medium=social'),
      now,
    });

    expect(resolved.status).toBe('redirect');
    if (resolved.status === 'redirect') {
      const dest = new URL(resolved.destinationUrl);
      expect(dest.searchParams.get('utm_source')).toBe('email');
      expect(dest.searchParams.get('utm_medium')).toBe('social');
      expect(dest.searchParams.get('utm_campaign')).toBe('spring');
    }

    // Verify raw Firestore document in clickEvents has NO raw IP anywhere
    const db = getFirestoreAdmin();
    const snap = await db
      .collection('clickEvents')
      .where('workspaceId', '==', workspace.id)
      .get();
    expect(snap.size).toBe(1);
    const storedDoc = snap.docs[0].data();
    const serialized = JSON.stringify(storedDoc);

    expect(storedDoc.ipHash).toMatch(/^[0-9a-f]{32}$/);
    expect('ip' in storedDoc).toBe(false);
    expect('rawIp' in storedDoc).toBe(false);
    expect(serialized).not.toContain(rawIp);
    expect(serialized).not.toContain(proxyIp);
    expect(serialized).not.toContain('secret123');
    expect(storedDoc.referrerHost).toBe('news.ycombinator.com');
    expect(storedDoc.device).toBe('mobile');
    expect(storedDoc.os).toBe('iOS');
    expect(storedDoc.browser).toBe('Safari');
    expect(storedDoc.coarseGeo).toEqual({ country: 'GB' });

    const s1d = await getAnalyticsSummary(workspace.id, { window: '1d' }, now);
    expect(s1d.totalClicks).toBe(1);
    expect(s1d.timeSeries).toHaveLength(24);
    expect(s1d.topLinks[0]).toMatchObject({ alias: 'spring-offer', clicks: 1 });
    expect(s1d.topCampaigns[0]).toMatchObject({ name: 'Spring Promo', clicks: 1 });
    expect(s1d.countries[0]).toMatchObject({ key: 'GB', clicks: 1 });

    const s7d = await getAnalyticsSummary(workspace.id, { window: '7d' }, now);
    expect(s7d.timeSeries).toHaveLength(7);
    expect(s7d.totalClicks).toBe(1);

    const s30d = await getAnalyticsSummary(workspace.id, { window: '30d' }, now);
    expect(s30d.timeSeries).toHaveLength(30);
    expect(s30d.totalClicks).toBe(1);
  });

  it('enforces bio slug uniqueness, cleans up old slug on rename, tracks views/clicks, and isolates workspaces', async () => {
    const { workspace: wsA } = await createWorkspace({ name: 'Bio Alpha' });
    const { workspace: wsB } = await createWorkspace({ name: 'Bio Beta' });

    const linkA = await createLink(wsA.id, {
      destinationUrl: 'https://example.com/a',
      customAlias: 'alpha-link',
    });
    const campA = await createCampaign(wsA.id, {
      name: 'Alpha Camp',
      defaultUtm: {},
    });

    await upsertWorkspaceBioPage(wsA.id, {
      slug: 'alpha-hub',
      title: 'Alpha Hub',
      bio: 'Links for Alpha',
      theme: 'ocean',
      accentColor: '#2A5BD7',
      items: [
        {
          id: 'item-1',
          label: 'Alpha Site',
          url: 'https://example.com/a',
          linkId: linkA.id,
          order: 0,
          isActive: true,
        },
      ],
    });

    // Duplicate bio slug in another workspace -> 409 Conflict
    await expect(
      upsertWorkspaceBioPage(wsB.id, {
        slug: 'alpha-hub',
        title: 'Beta Steal',
        theme: 'light',
        accentColor: '#2A5BD7',
        items: [],
      }),
    ).rejects.toBeInstanceOf(ConflictError);

    // Attaching wsA link to wsB bio -> 403 Forbidden
    await expect(
      upsertWorkspaceBioPage(wsB.id, {
        slug: 'beta-hub',
        title: 'Beta Hub',
        theme: 'light',
        accentColor: '#2A5BD7',
        items: [
          {
            label: 'Cross',
            url: 'https://example.com/a',
            linkId: linkA.id,
            order: 0,
            isActive: true,
          },
        ],
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);

    // Public view + item visit increment counters
    const pub = await getPublicBioPageBySlug('alpha-hub');
    expect(pub.viewCount).toBe(1);
    expect('workspaceId' in pub).toBe(false);

    await visitBioItem('alpha-hub', 'item-1', {
      headers: new Headers({ 'x-forwarded-for': '203.0.113.88' }),
    });

    // Rename slug -> old bioSlugs doc removed, counters preserved
    const renamed = await upsertWorkspaceBioPage(wsA.id, {
      slug: 'alpha-hub-v2',
      title: 'Alpha Hub V2',
      bio: 'Updated',
      theme: 'slate',
      accentColor: '#111827',
      items: [
        {
          id: 'item-1',
          label: 'Alpha Site',
          url: 'https://example.com/a',
          linkId: linkA.id,
          order: 0,
          isActive: true,
        },
      ],
    });
    expect(renamed.viewCount).toBe(1);
    expect(renamed.items[0].clickCount).toBe(1);

    const db = getFirestoreAdmin();
    const oldSlugDoc = await db.collection('bioSlugs').doc('alpha-hub').get();
    expect(oldSlugDoc.exists).toBe(false);

    // Cross-workspace link & campaign isolation (403 / 404)
    await expect(getLink(wsB.id, linkA.id)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      updateLink(wsB.id, linkA.id, { title: 'Tampered' }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(deleteLink(wsB.id, linkA.id)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(getLink(wsB.id, 'does-not-exist')).rejects.toBeInstanceOf(NotFoundError);

    await expect(getCampaign(wsB.id, campA.id)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      updateCampaign(wsB.id, campA.id, { name: 'Tampered' }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(deleteCampaign(wsB.id, campA.id)).rejects.toBeInstanceOf(ForbiddenError);
  });
});
