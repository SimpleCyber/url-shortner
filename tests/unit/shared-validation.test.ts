import { describe, expect, it } from 'vitest';
import {
  AUTO_ALIAS_ALPHABET,
  AUTO_ALIAS_LENGTH,
  AUTO_ALIAS_REGEX,
  CUSTOM_ALIAS_MAX_LENGTH,
  CUSTOM_ALIAS_MIN_LENGTH,
  DEFAULT_QR_CONFIG,
  DESTINATION_URL_MAX_LENGTH,
  LOST_WORKSPACE_WARNING,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  QR_MAX_SIZE,
  QR_MIN_SIZE,
  RESERVED_ALIASES,
  UTM_FIELD_MAX_LENGTH,
  WORKSPACE_NAME_MAX_LENGTH,
  WORKSPACE_NAME_MIN_LENGTH,
  WORKSPACE_SLUG_REGEX,
} from '@/shared/constants';
import {
  aliasSchema,
  analyticsQuerySchema,
  bioSlugSchema,
  bulkCreateLinksSchema,
  createCampaignSchema,
  createLinkSchema,
  destinationUrlSchema,
  futureExpirationSchema,
  isReservedAlias,
  isSafeHttpUrl,
  isValidQrTarget,
  normalizeAlias,
  normalizeBioSlug,
  normalizeWorkspaceName,
  passwordInputSchema,
  qrConfigSchema,
  qrQuerySchema,
  unlockLinkSchema,
  updateCampaignSchema,
  updateLinkSchema,
  upsertBioPageSchema,
  utmParamsSchema,
  validateExpirationDate,
  workspaceNameInputSchema,
} from '@/shared/validation';

describe('shared constants and validation', () => {
  describe('workspace normalization & validation', () => {
    it('normalizes mixed-case names, spaces, and punctuation into lowercase hyphenated slugs', () => {
      expect(normalizeWorkspaceName('  Growth Team 2026!  ')).toBe('growth-team-2026');
      expect(normalizeWorkspaceName('---My__Brand   Links---')).toBe('my-brand-links');
      expect(normalizeWorkspaceName('Acme Corp')).toBe('acme-corp');
    });

    it('accepts valid workspace names of length 3..50 producing valid slugs', () => {
      expect(workspaceNameInputSchema.safeParse({ name: 'abc' }).success).toBe(true);
      expect(workspaceNameInputSchema.safeParse({ name: 'Marketing Team Alpha' }).success).toBe(
        true,
      );
      const maxName = 'a'.repeat(WORKSPACE_NAME_MAX_LENGTH);
      expect(WORKSPACE_SLUG_REGEX.test(maxName)).toBe(true);
      expect(workspaceNameInputSchema.safeParse({ name: maxName }).success).toBe(true);
    });

    it('rejects workspace names that are too short, too long, or lack alphanumeric slug length', () => {
      expect(workspaceNameInputSchema.safeParse({ name: '' }).success).toBe(false);
      expect(
        workspaceNameInputSchema.safeParse({
          name: 'a'.repeat(WORKSPACE_NAME_MIN_LENGTH - 1),
        }).success,
      ).toBe(false);
      expect(
        workspaceNameInputSchema.safeParse({
          name: 'a'.repeat(WORKSPACE_NAME_MAX_LENGTH + 1),
        }).success,
      ).toBe(false);
      expect(workspaceNameInputSchema.safeParse({ name: '---' }).success).toBe(false);
      expect(workspaceNameInputSchema.safeParse({ name: 'a!' }).success).toBe(false);
    });

    it('exports a clear lost-workspace warning message', () => {
      expect(LOST_WORKSPACE_WARNING.toLowerCase()).toContain('unique name');
      expect(LOST_WORKSPACE_WARNING.toLowerCase()).toContain('lose');
    });
  });

  describe('alias validation & reserved blocklist', () => {
    it('defines 7-char lowercase Base36 auto-alias rules', () => {
      expect(AUTO_ALIAS_LENGTH).toBe(7);
      expect(AUTO_ALIAS_ALPHABET).toBe('0123456789abcdefghijklmnopqrstuvwxyz');
      expect(AUTO_ALIAS_REGEX.test('a1b2c3d')).toBe(true);
      expect(AUTO_ALIAS_REGEX.test('A1B2C3D')).toBe(false);
      expect(AUTO_ALIAS_REGEX.test('a1b2c3')).toBe(false);
    });

    it('normalizes aliases to trimmed lowercase and accepts valid 3..40 char aliases', () => {
      expect(normalizeAlias('  My_Launch-26  ')).toBe('my_launch-26');
      const minAlias = 'a'.repeat(CUSTOM_ALIAS_MIN_LENGTH);
      const maxAlias = 'z'.repeat(CUSTOM_ALIAS_MAX_LENGTH);
      expect(aliasSchema.parse('  Spring_Sale-2026  ')).toBe('spring_sale-2026');
      expect(aliasSchema.safeParse(minAlias).success).toBe(true);
      expect(aliasSchema.safeParse(maxAlias).success).toBe(true);
    });

    it('rejects too-short, too-long, and invalid-character aliases', () => {
      expect(aliasSchema.safeParse('ab').success).toBe(false);
      expect(aliasSchema.safeParse('a'.repeat(CUSTOM_ALIAS_MAX_LENGTH + 1)).success).toBe(false);
      expect(aliasSchema.safeParse('bad alias').success).toBe(false);
      expect(aliasSchema.safeParse('bad/alias').success).toBe(false);
      expect(aliasSchema.safeParse('bad?alias').success).toBe(false);
    });

    it('rejects all reserved aliases regardless of casing or whitespace', () => {
      for (const reserved of RESERVED_ALIASES) {
        expect(isReservedAlias(reserved)).toBe(true);
        expect(isReservedAlias(`  ${reserved.toUpperCase()}  `)).toBe(true);
        expect(aliasSchema.safeParse(reserved).success).toBe(false);
        expect(aliasSchema.safeParse(reserved.toUpperCase()).success).toBe(false);
      }
      expect(isReservedAlias('launch-2026')).toBe(false);
    });
  });

  describe('destination URL safety', () => {
    it('accepts valid http and https URLs', () => {
      expect(isSafeHttpUrl('https://example.com/path?x=1&y=2')).toBe(true);
      expect(isSafeHttpUrl('http://sub.domain.co.uk:8080/hello')).toBe(true);
      expect(destinationUrlSchema.parse('  https://example.com/a  ')).toBe(
        'https://example.com/a',
      );
    });

    it('rejects dangerous protocols, malformed URLs, and oversized URLs', () => {
      const dangerous = [
        'javascript:alert(1)',
        'JAVASCRIPT:alert(1)',
        'data:text/html,<script>alert(1)</script>',
        'vbscript:msgbox(1)',
        'file:///etc/passwd',
        'ftp://example.com/file',
        'not-a-url',
        '',
        '   ',
      ];
      for (const bad of dangerous) {
        expect(isSafeHttpUrl(bad)).toBe(false);
        expect(destinationUrlSchema.safeParse(bad).success).toBe(false);
      }

      const oversized = `https://example.com/${'a'.repeat(DESTINATION_URL_MAX_LENGTH)}`;
      expect(oversized.length).toBeGreaterThan(DESTINATION_URL_MAX_LENGTH);
      expect(isSafeHttpUrl(oversized)).toBe(false);
      expect(destinationUrlSchema.safeParse(oversized).success).toBe(false);
    });
  });

  describe('expiration & password validation', () => {
    it('accepts future ISO-8601 dates within 10 years and rejects past/invalid/>10y dates', () => {
      const now = Date.parse('2026-06-01T00:00:00.000Z');
      const validFuture = '2026-12-31T23:59:59.000Z';
      const ok = validateExpirationDate(validFuture, now);
      expect(ok.valid).toBe(true);
      expect(ok.isoString).toBe(validFuture);

      expect(validateExpirationDate('', now).valid).toBe(false);
      expect(validateExpirationDate('not-a-date', now).valid).toBe(false);
      expect(validateExpirationDate('2026-05-01T00:00:00.000Z', now).valid).toBe(false);
      expect(validateExpirationDate('2026-06-01T00:00:00.000Z', now).valid).toBe(false);
      expect(validateExpirationDate('2038-01-01T00:00:00.000Z', now).valid).toBe(false);

      const farFuture = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      expect(futureExpirationSchema.safeParse(farFuture).success).toBe(true);
      expect(futureExpirationSchema.safeParse('2000-01-01T00:00:00.000Z').success).toBe(false);
    });

    it('validates password length 4..128', () => {
      expect(passwordInputSchema.safeParse('a'.repeat(PASSWORD_MIN_LENGTH)).success).toBe(true);
      expect(passwordInputSchema.safeParse('a'.repeat(PASSWORD_MAX_LENGTH)).success).toBe(true);
      expect(passwordInputSchema.safeParse('a'.repeat(PASSWORD_MIN_LENGTH - 1)).success).toBe(false);
      expect(passwordInputSchema.safeParse('a'.repeat(PASSWORD_MAX_LENGTH + 1)).success).toBe(false);
    });
  });

  describe('QR config & target validation', () => {
    it('validates #RRGGBB colors, size 128..1024, and defaults', () => {
      expect(qrConfigSchema.parse({})).toEqual(DEFAULT_QR_CONFIG);
      expect(
        qrConfigSchema.parse({ fgColor: '#AA11BB', bgColor: '#00ff99', size: '512' }),
      ).toEqual({
        fgColor: '#AA11BB',
        bgColor: '#00ff99',
        size: 512,
      });

      expect(qrConfigSchema.safeParse({ fgColor: '#123' }).success).toBe(false);
      expect(qrConfigSchema.safeParse({ fgColor: '112233' }).success).toBe(false);
      expect(qrConfigSchema.safeParse({ bgColor: 'red' }).success).toBe(false);
      expect(qrConfigSchema.safeParse({ size: QR_MIN_SIZE - 1 }).success).toBe(false);
      expect(qrConfigSchema.safeParse({ size: QR_MAX_SIZE + 1 }).success).toBe(false);
      expect(qrConfigSchema.safeParse({ size: 256.5 }).success).toBe(false);
    });

    it('validates QR query targets (safe URLs or non-reserved aliases)', () => {
      expect(isValidQrTarget('https://example.com')).toBe(true);
      expect(isValidQrTarget('launch26')).toBe(true);
      expect(isValidQrTarget('LAUNCH_26')).toBe(true);
      expect(isValidQrTarget('api')).toBe(false);
      expect(isValidQrTarget('javascript:alert(1)')).toBe(false);

      const parsed = qrQuerySchema.parse({ target: 'my-alias', format: 'png', download: '1' });
      expect(parsed).toEqual({
        target: 'my-alias',
        format: 'png',
        fg: DEFAULT_QR_CONFIG.fgColor,
        bg: DEFAULT_QR_CONFIG.bgColor,
        size: DEFAULT_QR_CONFIG.size,
        download: true,
      });
    });
  });

  describe('UTM, link, campaign, bio & analytics schemas', () => {
    it('enforces UTM max length 100 and trims blank fields to undefined', () => {
      const parsed = utmParamsSchema.parse({
        source: '  newsletter ',
        medium: '   ',
        campaign: 'spring',
      });
      expect(parsed).toEqual({
        source: 'newsletter',
        medium: undefined,
        campaign: 'spring',
      });

      expect(
        utmParamsSchema.safeParse({ source: 'x'.repeat(UTM_FIELD_MAX_LENGTH + 1) }).success,
      ).toBe(false);
      expect(utmParamsSchema.safeParse({ extraKey: 'nope' }).success).toBe(false);
    });

    it('validates createLinkSchema, updateLinkSchema, bulkCreateLinksSchema, and unlockLinkSchema', () => {
      const created = createLinkSchema.parse({
        destinationUrl: 'https://example.com',
        customAlias: '',
        expiresAt: '',
        password: '',
      });
      expect(created.customAlias).toBeUndefined();
      expect(created.expiresAt).toBeUndefined();
      expect(created.password).toBeUndefined();
      expect(created.qrEnabled).toBe(false);

      expect(
        createLinkSchema.safeParse({
          destinationUrl: 'javascript:alert(1)',
        }).success,
      ).toBe(false);

      expect(
        updateLinkSchema.safeParse({
          expiresAt: null,
          password: null,
          isActive: false,
        }).success,
      ).toBe(true);

      expect(
        bulkCreateLinksSchema.safeParse({
          items: [],
        }).success,
      ).toBe(false);

      expect(
        bulkCreateLinksSchema.safeParse({
          items: Array.from({ length: 101 }, () => ({ destinationUrl: 'https://example.com' })),
        }).success,
      ).toBe(false);

      const unlock = unlockLinkSchema.parse({ alias: '  Secret_Link ', password: 'pass' });
      expect(unlock).toEqual({ alias: 'secret_link', password: 'pass' });
    });

    it('validates bio slug normalization, reserved rejection, and upsertBioPageSchema', () => {
      expect(normalizeBioSlug('  Creator_Hub 2026! ')).toBe('creator-hub-2026');
      expect(bioSlugSchema.parse('Creator-Page')).toBe('creator-page');
      expect(bioSlugSchema.safeParse('ab').success).toBe(false);
      expect(bioSlugSchema.safeParse('a'.repeat(41)).success).toBe(false);
      expect(bioSlugSchema.safeParse('bio').success).toBe(false);
      expect(bioSlugSchema.safeParse('api').success).toBe(false);

      const bioPage = upsertBioPageSchema.parse({
        slug: 'my-creator-bio',
        title: 'My Links',
        theme: 'ocean',
        items: [
          {
            label: 'Website',
            url: 'https://example.com',
            order: 0,
            isActive: true,
          },
        ],
      });
      expect(bioPage.accentColor).toBe('#2A5BD7');
      expect(
        upsertBioPageSchema.safeParse({
          slug: 'valid-slug',
          title: 'Bad Item',
          items: [{ label: 'XSS', url: 'javascript:alert(1)', order: 0, isActive: true }],
        }).success,
      ).toBe(false);
    });

    it('validates campaign and analytics schemas', () => {
      expect(
        createCampaignSchema.parse({ name: 'Q4 Launch' }),
      ).toEqual({ name: 'Q4 Launch', defaultUtm: {} });
      expect(updateCampaignSchema.safeParse({ name: 'A' }).success).toBe(false);

      expect(analyticsQuerySchema.parse({})).toEqual({ window: '7d' });
      expect(analyticsQuerySchema.parse({ window: '1d' }).window).toBe('1d');
      expect(analyticsQuerySchema.parse({ window: '30d' }).window).toBe('30d');
      expect(analyticsQuerySchema.safeParse({ window: '90d' }).success).toBe(false);
    });
  });
});
