export type AnalyticsWindow = '1d' | '7d' | '30d';
export type DeviceCategory = 'desktop' | 'mobile' | 'tablet' | 'bot' | 'unknown';
export type BioTheme = 'light' | 'ocean' | 'sunset' | 'slate';
export type BioAvatarType = 'initial' | 'favicon' | 'preset' | 'upload';

export interface UtmParams {
  source?: string;
  medium?: string;
  campaign?: string;
  term?: string;
  content?: string;
}

export interface WorkspaceDTO {
  id: string;
  name: string;
  normalizedName: string;
  createdAt: string;
  updatedAt: string;
}

export interface QrConfig {
  fgColor: string;
  bgColor: string;
  size: number;
}

export interface LinkDTO {
  id: string;
  workspaceId: string;
  alias: string;
  shortPath: string; // `/r/${alias}`
  destinationUrl: string;
  title?: string;
  campaignId?: string;
  utmDefaults?: UtmParams;
  expiresAt?: string | null;
  hasPassword: boolean; // Never expose passwordHash
  qrEnabled: boolean;
  qrConfig?: QrConfig;
  isActive: boolean;
  clickCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface BulkLinkItemInput {
  destinationUrl: string;
  customAlias?: string;
  title?: string;
  expiresAt?: string;
  utmDefaults?: UtmParams;
}

export interface BulkLinkResultItem {
  index: number;
  inputUrl: string;
  status: 'created' | 'error';
  link?: LinkDTO;
  error?: string;
}

export interface CampaignDTO {
  id: string;
  workspaceId: string;
  name: string;
  description?: string;
  defaultUtm: UtmParams;
  linkCount: number;
  clickCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface BioLinkItem {
  id: string;
  label: string;
  url: string;
  linkId?: string;
  order: number;
  isActive: boolean;
  clickCount: number;
}

export interface BioPageDTO {
  id: string;
  workspaceId: string;
  slug: string;
  title: string;
  bio: string;
  theme: BioTheme;
  accentColor: string;
  avatarType?: BioAvatarType;
  avatarValue?: string;
  items: BioLinkItem[];
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublicBioPageDTO {
  id: string;
  slug: string;
  title: string;
  bio: string;
  theme: BioTheme;
  accentColor: string;
  avatarType?: BioAvatarType;
  avatarValue?: string;
  items: BioLinkItem[];
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ClickEventRecord {
  id: string;
  workspaceId: string;
  linkId?: string; // Present for short-link clicks and bio items linked to a short link
  alias?: string;
  campaignId?: string;
  bioPageId?: string;
  bioItemId?: string;
  timestamp: string; // ISO-8601 UTC
  dayKey: string; // YYYY-MM-DD
  referrerHost: string; // 'direct' or hostname only
  device: DeviceCategory;
  os: string;
  browser: string;
  utm: UtmParams;
  coarseGeo: { country: string };
  ipHash: string; // HMAC-SHA256 hex digest (32 chars) or 'anonymous', NO raw IP
}

export interface TimeSeriesPoint {
  bucket: string; // ISO date or hour label
  label: string; // Display label e.g. "May 18" or "14:00"
  clicks: number;
}

export interface BreakdownItem {
  key: string;
  clicks: number;
  share: number; // 0..100
}

export interface AnalyticsSummaryDTO {
  window: AnalyticsWindow;
  totalClicks: number;
  previousPeriodClicks: number;
  deltaPercent: number; // 0 if prev==0 && curr==0; 100 if prev==0 && curr>0
  timeSeries: TimeSeriesPoint[];
  topLinks: Array<{ linkId: string; alias: string; destinationUrl: string; clicks: number }>;
  topCampaigns: Array<{ campaignId: string; name: string; clicks: number }>;
  utmSources: BreakdownItem[];
  utmCampaigns: BreakdownItem[];
  referrers: BreakdownItem[];
  devices: BreakdownItem[];
  operatingSystems: BreakdownItem[];
  browsers: BreakdownItem[];
  countries: BreakdownItem[];
}

export interface WorkspaceSessionPayload {
  workspaceId: string;
  normalizedName: string;
  iat: number;
}

export interface WorkspaceResponse {
  workspace: WorkspaceDTO | null;
  warning: string;
}

export interface CreateLinkInput {
  destinationUrl: string;
  customAlias?: string;
  title?: string;
  campaignId?: string;
  utmDefaults?: UtmParams;
  expiresAt?: string;
  password?: string;
  qrEnabled?: boolean;
  qrConfig?: Partial<QrConfig>;
}

export interface UpdateLinkInput {
  destinationUrl?: string;
  customAlias?: string;
  title?: string | null;
  campaignId?: string | null;
  utmDefaults?: UtmParams | null;
  expiresAt?: string | null;
  password?: string | null;
  qrEnabled?: boolean;
  qrConfig?: Partial<QrConfig> | null;
  isActive?: boolean;
}

export interface BulkCreateLinksInput {
  items: BulkLinkItemInput[];
  sharedCampaignId?: string;
  sharedUtmDefaults?: UtmParams;
  sharedExpiresAt?: string;
}

export interface BulkCreateLinksResponse {
  results: BulkLinkResultItem[];
  createdCount: number;
  failedCount: number;
}

export interface CreateCampaignInput {
  name: string;
  description?: string;
  defaultUtm: UtmParams;
}

export interface UpdateCampaignInput {
  name?: string;
  description?: string | null;
  defaultUtm?: UtmParams;
}

export interface BioLinkItemInput {
  id?: string;
  label: string;
  url: string;
  linkId?: string;
  order: number;
  isActive: boolean;
}

export interface UpsertBioPageInput {
  id?: string;
  createNew?: boolean;
  slug: string;
  title: string;
  bio?: string;
  theme: BioTheme;
  accentColor: string;
  avatarType?: BioAvatarType;
  avatarValue?: string;
  items: BioLinkItemInput[];
}

export interface ApiErrorResponse {
  error: string;
  code?: string;
  details?: unknown;
}
