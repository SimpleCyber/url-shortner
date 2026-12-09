import { z } from 'zod';
import {
  ALIAS_REGEX,
  ANALYTICS_WINDOWS,
  BIO_ITEMS_MAX_COUNT,
  BIO_SLUG_MAX_LENGTH,
  BIO_SLUG_MIN_LENGTH,
  BIO_SLUG_REGEX,
  BIO_TEXT_MAX_LENGTH,
  BIO_THEMES,
  BULK_MAX_ITEMS,
  CUSTOM_ALIAS_MAX_LENGTH,
  CUSTOM_ALIAS_MIN_LENGTH,
  DEFAULT_QR_CONFIG,
  DESCRIPTION_MAX_LENGTH,
  DESTINATION_URL_MAX_LENGTH,
  HEX_COLOR_REGEX,
  MAX_EXPIRATION_YEARS,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  QR_MAX_SIZE,
  QR_MIN_SIZE,
  RESERVED_ALIAS_SET,
  TITLE_MAX_LENGTH,
  UTM_FIELD_MAX_LENGTH,
  WORKSPACE_NAME_MAX_LENGTH,
  WORKSPACE_NAME_MIN_LENGTH,
  WORKSPACE_SLUG_REGEX,
} from './constants';

export function normalizeWorkspaceName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function normalizeAlias(alias: string): string {
  return alias.trim().toLowerCase();
}

export function normalizeBioSlug(slug: string): string {
  return slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function isReservedAlias(alias: string): boolean {
  return RESERVED_ALIAS_SET.has(normalizeAlias(alias));
}

export function normalizeDestinationUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  // Leave explicit schemes (http:, https:, javascript:, ftp:, etc.) untouched
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return trimmed;
  }
  // Auto-prepend https:// for bare domains like "flejet.in" or "flejet.in/path"
  if (!/\s/.test(trimmed) && /^[^/]+\.[^/]+/.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > DESTINATION_URL_MAX_LENGTH) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      Boolean(parsed.hostname)
    );
  } catch {
    return false;
  }
}

export function validateExpirationDate(
  rawIso: string,
  nowMs: number = Date.now(),
): { valid: boolean; isoString?: string; error?: string } {
  const trimmed = rawIso.trim();
  if (!trimmed) {
    return { valid: false, error: 'Expiration date cannot be empty.' };
  }
  const timestamp = Date.parse(trimmed);
  if (Number.isNaN(timestamp)) {
    return { valid: false, error: 'Expiration date must be a valid ISO-8601 date.' };
  }
  if (timestamp <= nowMs) {
    return { valid: false, error: 'Expiration date must be in the future.' };
  }
  const maxMs = nowMs + MAX_EXPIRATION_YEARS * 365.25 * 24 * 60 * 60 * 1000;
  if (timestamp > maxMs) {
    return {
      valid: false,
      error: `Expiration date cannot exceed ${MAX_EXPIRATION_YEARS} years from now.`,
    };
  }
  return { valid: true, isoString: new Date(timestamp).toISOString() };
}

export function isValidQrTarget(target: string): boolean {
  const trimmed = target.trim();
  if (!trimmed) return false;
  if (isSafeHttpUrl(trimmed)) return true;
  const normalized = normalizeAlias(trimmed);
  return ALIAS_REGEX.test(normalized) && !isReservedAlias(normalized);
}

const optionalTrimmedString = (maxLength: number) =>
  z.preprocess(
    (val) => {
      if (typeof val === 'string') {
        const trimmed = val.trim();
        return trimmed.length === 0 ? undefined : trimmed;
      }
      return val;
    },
    z.string().max(maxLength).optional(),
  );

export const utmParamsSchema = z
  .object({
    source: optionalTrimmedString(UTM_FIELD_MAX_LENGTH),
    medium: optionalTrimmedString(UTM_FIELD_MAX_LENGTH),
    campaign: optionalTrimmedString(UTM_FIELD_MAX_LENGTH),
    term: optionalTrimmedString(UTM_FIELD_MAX_LENGTH),
    content: optionalTrimmedString(UTM_FIELD_MAX_LENGTH),
  })
  .strict();

export const qrConfigSchema = z
  .object({
    fgColor: z
      .string()
      .trim()
      .regex(HEX_COLOR_REGEX, 'Foreground color must be a #RRGGBB hex value')
      .default(DEFAULT_QR_CONFIG.fgColor),
    bgColor: z
      .string()
      .trim()
      .regex(HEX_COLOR_REGEX, 'Background color must be a #RRGGBB hex value')
      .default(DEFAULT_QR_CONFIG.bgColor),
    size: z.coerce
      .number()
      .int()
      .min(QR_MIN_SIZE, `QR size must be at least ${QR_MIN_SIZE}`)
      .max(QR_MAX_SIZE, `QR size must be at most ${QR_MAX_SIZE}`)
      .default(DEFAULT_QR_CONFIG.size),
  })
  .strict();

export const destinationUrlSchema = z
  .string()
  .trim()
  .min(1, 'Destination URL is required')
  .max(
    DESTINATION_URL_MAX_LENGTH,
    `Destination URL must be at most ${DESTINATION_URL_MAX_LENGTH} characters`,
  )
  .transform(normalizeDestinationUrl)
  .refine(isSafeHttpUrl, {
    message: 'Destination URL must be a valid http:// or https:// URL',
  });

export const workspaceNameInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(
      WORKSPACE_NAME_MIN_LENGTH,
      `Workspace name must be at least ${WORKSPACE_NAME_MIN_LENGTH} characters`,
    )
    .max(
      WORKSPACE_NAME_MAX_LENGTH,
      `Workspace name must be at most ${WORKSPACE_NAME_MAX_LENGTH} characters`,
    )
    .refine((val) => WORKSPACE_SLUG_REGEX.test(normalizeWorkspaceName(val)), {
      message:
        'Workspace name must produce a 3–50 character alphanumeric slug (letters, numbers, spaces, or hyphens)',
    }),
});

export const aliasSchema = z
  .string()
  .transform((val) => normalizeAlias(val))
  .refine(
    (val) =>
      val.length >= CUSTOM_ALIAS_MIN_LENGTH &&
      val.length <= CUSTOM_ALIAS_MAX_LENGTH &&
      ALIAS_REGEX.test(val),
    {
      message: `Alias must be ${CUSTOM_ALIAS_MIN_LENGTH}–${CUSTOM_ALIAS_MAX_LENGTH} characters using lowercase letters, numbers, hyphens, or underscores`,
    },
  )
  .refine((val) => !isReservedAlias(val), {
    message: 'This alias is reserved and cannot be used',
  });

export const bioSlugSchema = z
  .string()
  .transform((val) => normalizeBioSlug(val))
  .refine(
    (val) =>
      val.length >= BIO_SLUG_MIN_LENGTH &&
      val.length <= BIO_SLUG_MAX_LENGTH &&
      BIO_SLUG_REGEX.test(val),
    {
      message: `Bio slug must be ${BIO_SLUG_MIN_LENGTH}–${BIO_SLUG_MAX_LENGTH} characters using lowercase letters, numbers, and hyphens`,
    },
  )
  .refine((val) => !isReservedAlias(val), {
    message: 'This bio slug is reserved and cannot be used',
  });

export const futureExpirationSchema = z
  .string()
  .trim()
  .superRefine((val, ctx) => {
    const check = validateExpirationDate(val);
    if (!check.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: check.error ?? 'Invalid expiration date',
      });
    }
  })
  .transform((val) => new Date(val.trim()).toISOString());

export const passwordInputSchema = z
  .string()
  .min(
    PASSWORD_MIN_LENGTH,
    `Password must be at least ${PASSWORD_MIN_LENGTH} characters`,
  )
  .max(
    PASSWORD_MAX_LENGTH,
    `Password must be at most ${PASSWORD_MAX_LENGTH} characters`,
  );

export const createLinkSchema = z.object({
  destinationUrl: destinationUrlSchema,
  customAlias: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    aliasSchema.optional(),
  ),
  title: optionalTrimmedString(TITLE_MAX_LENGTH),
  campaignId: optionalTrimmedString(100),
  utmDefaults: utmParamsSchema.optional(),
  expiresAt: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    futureExpirationSchema.optional(),
  ),
  password: z.preprocess(
    (val) => (typeof val === 'string' && val === '' ? undefined : val),
    passwordInputSchema.optional(),
  ),
  qrEnabled: z.boolean().optional().default(false),
  qrConfig: qrConfigSchema.partial().optional(),
});

export const updateLinkSchema = z.object({
  destinationUrl: destinationUrlSchema.optional(),
  customAlias: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    aliasSchema.optional(),
  ),
  title: z
    .union([z.string().trim().max(TITLE_MAX_LENGTH), z.null()])
    .optional(),
  campaignId: z
    .union([z.string().trim().min(1).max(100), z.null()])
    .optional(),
  utmDefaults: z.union([utmParamsSchema, z.null()]).optional(),
  expiresAt: z
    .union([
      z.null(),
      z.preprocess(
        (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
        z.union([z.null(), futureExpirationSchema]),
      ),
    ])
    .optional(),
  password: z.union([z.null(), passwordInputSchema]).optional(),
  qrEnabled: z.boolean().optional(),
  qrConfig: z.union([qrConfigSchema.partial(), z.null()]).optional(),
  isActive: z.boolean().optional(),
});

export const bulkLinkItemSchema = z.object({
  destinationUrl: destinationUrlSchema,
  customAlias: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    aliasSchema.optional(),
  ),
  title: optionalTrimmedString(TITLE_MAX_LENGTH),
  expiresAt: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    futureExpirationSchema.optional(),
  ),
  utmDefaults: utmParamsSchema.optional(),
});

export const bulkCreateLinksSchema = z.object({
  items: z
    .array(bulkLinkItemSchema)
    .min(1, 'At least one link is required')
    .max(BULK_MAX_ITEMS, `Maximum ${BULK_MAX_ITEMS} links per bulk batch`),
  sharedCampaignId: optionalTrimmedString(100),
  sharedUtmDefaults: utmParamsSchema.optional(),
  sharedExpiresAt: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    futureExpirationSchema.optional(),
  ),
});

export const unlockLinkSchema = z.object({
  alias: z
    .string()
    .trim()
    .min(1, 'Alias is required')
    .transform((val) => normalizeAlias(val)),
  password: z.string().min(1, 'Password is required').max(PASSWORD_MAX_LENGTH),
  utm: utmParamsSchema.optional(),
});

export const qrQuerySchema = z.object({
  target: z
    .string()
    .trim()
    .min(1, 'QR target is required')
    .max(DESTINATION_URL_MAX_LENGTH)
    .refine(isValidQrTarget, {
      message: 'QR target must be a valid http(s) URL or short link alias',
    }),
  format: z.enum(['svg', 'png']).default('svg'),
  fg: z
    .string()
    .trim()
    .regex(HEX_COLOR_REGEX, 'Foreground color must be #RRGGBB')
    .default(DEFAULT_QR_CONFIG.fgColor),
  bg: z
    .string()
    .trim()
    .regex(HEX_COLOR_REGEX, 'Background color must be #RRGGBB')
    .default(DEFAULT_QR_CONFIG.bgColor),
  size: z.coerce
    .number()
    .int()
    .min(QR_MIN_SIZE)
    .max(QR_MAX_SIZE)
    .default(DEFAULT_QR_CONFIG.size),
  download: z
    .preprocess(
      (val) => val === '1' || val === 'true' || val === true,
      z.boolean(),
    )
    .default(false),
});

export const createCampaignSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Campaign name must be at least 2 characters')
    .max(80, 'Campaign name must be at most 80 characters'),
  description: optionalTrimmedString(DESCRIPTION_MAX_LENGTH),
  defaultUtm: utmParamsSchema.default({}),
});

export const updateCampaignSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Campaign name must be at least 2 characters')
    .max(80, 'Campaign name must be at most 80 characters')
    .optional(),
  description: z
    .union([z.string().trim().max(DESCRIPTION_MAX_LENGTH), z.null()])
    .optional(),
  defaultUtm: utmParamsSchema.optional(),
});

export const bioLinkItemInputSchema = z.object({
  id: optionalTrimmedString(64),
  label: z
    .string()
    .trim()
    .min(1, 'Link label is required')
    .max(80, 'Link label must be at most 80 characters'),
  url: destinationUrlSchema,
  linkId: optionalTrimmedString(100),
  order: z.number().int().min(0).max(1000),
  isActive: z.boolean().default(true),
});

export const upsertBioPageSchema = z.object({
  id: z.string().trim().min(1).max(120).optional(),
  createNew: z.boolean().optional(),
  slug: bioSlugSchema,
  title: z
    .string()
    .trim()
    .min(1, 'Bio page title is required')
    .max(80, 'Bio page title must be at most 80 characters'),
  bio: z
    .string()
    .trim()
    .max(BIO_TEXT_MAX_LENGTH, `Bio must be at most ${BIO_TEXT_MAX_LENGTH} characters`)
    .default(''),
  theme: z.enum(BIO_THEMES).default('light'),
  accentColor: z
    .string()
    .trim()
    .regex(HEX_COLOR_REGEX, 'Accent color must be a #RRGGBB hex value')
    .default('#2A5BD7'),
  avatarType: z.enum(['initial', 'favicon', 'preset', 'upload']).optional(),
  avatarValue: z.string().trim().max(500).optional(),
  items: z
    .array(bioLinkItemInputSchema)
    .max(BIO_ITEMS_MAX_COUNT, `Maximum ${BIO_ITEMS_MAX_COUNT} bio links allowed`)
    .default([]),
});

export const analyticsQuerySchema = z.object({
  window: z.enum(ANALYTICS_WINDOWS).default('7d'),
  linkId: optionalTrimmedString(100),
  campaignId: optionalTrimmedString(100),
});
