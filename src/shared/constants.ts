export const WORKSPACE_NAME_MIN_LENGTH = 3;
export const WORKSPACE_NAME_MAX_LENGTH = 50;
export const WORKSPACE_SLUG_REGEX = /^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/;

export const AUTO_ALIAS_LENGTH = 7;
export const AUTO_ALIAS_ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz';
export const AUTO_ALIAS_REGEX = /^[a-z0-9]{7}$/;

export const CUSTOM_ALIAS_MIN_LENGTH = 3;
export const CUSTOM_ALIAS_MAX_LENGTH = 40;
export const ALIAS_REGEX = /^[a-z0-9_-]{3,40}$/;

export const BIO_SLUG_MIN_LENGTH = 3;
export const BIO_SLUG_MAX_LENGTH = 40;
export const BIO_SLUG_REGEX = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;

export const DESTINATION_URL_MAX_LENGTH = 2048;
export const TITLE_MAX_LENGTH = 160;
export const DESCRIPTION_MAX_LENGTH = 500;
export const BIO_TEXT_MAX_LENGTH = 500;
export const BIO_ITEMS_MAX_COUNT = 50;

export const PASSWORD_MIN_LENGTH = 4;
export const PASSWORD_MAX_LENGTH = 128;

export const UTM_FIELD_MAX_LENGTH = 100;
export const BULK_MAX_ITEMS = 100;
export const MAX_EXPIRATION_YEARS = 10;

export const RESERVED_ALIASES = [
  'api',
  'r',
  'bio',
  'unlock',
  'links',
  'qr',
  'campaigns',
  'analytics',
  'settings',
  'workspace',
  'bulk',
  'health',
  'link-unavailable',
  '_next',
  'favicon.ico',
] as const;

export const RESERVED_ALIAS_SET: ReadonlySet<string> = new Set(RESERVED_ALIASES);

export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export const QR_MIN_SIZE = 128;
export const QR_MAX_SIZE = 1024;
export const DEFAULT_QR_CONFIG = {
  fgColor: '#111827',
  bgColor: '#FFFFFF',
  size: 256,
} as const;

export const BIO_THEMES = ['light', 'ocean', 'sunset', 'slate'] as const;
export const ANALYTICS_WINDOWS = ['1d', '7d', '30d'] as const;

export const WORKSPACE_SESSION_COOKIE_NAME = 'ws_session';
export const WORKSPACE_SESSION_MAX_AGE_SECONDS = 2_592_000; // 30 days

export const LOST_WORKSPACE_WARNING =
  'Important: Guest workspaces are accessed by their unique name. Sign in with Google or Email to protect your access — otherwise, if you lose this workspace name, you will permanently lose access to all links, QR codes, bio pages, and analytics inside it.';
