import type {
  BioAvatarType,
  BioLinkItem,
  BioTheme,
  ClickEventRecord,
  QrConfig,
  UtmParams,
} from '@/shared/types';

export interface StoredWorkspace {
  id: string;
  name: string;
  normalizedName: string;
  createdAt: string;
  updatedAt: string;
  schemaVersion: 1;
}

export interface StoredWorkspaceName {
  workspaceId: string;
  normalizedName: string;
  createdAt: string;
}

export interface StoredLink {
  id: string;
  workspaceId: string;
  alias: string;
  destinationUrl: string;
  title?: string;
  campaignId?: string;
  utmDefaults?: UtmParams;
  expiresAt?: string | null;
  passwordHash?: string;
  qrEnabled: boolean;
  qrConfig?: QrConfig;
  isActive: boolean;
  clickCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface StoredAlias {
  alias: string;
  linkId: string;
  workspaceId: string;
  destinationUrl: string;
  expiresAt?: string | null;
  passwordHash?: string;
  isActive: boolean;
  campaignId?: string;
  utmDefaults?: UtmParams;
}

export interface StoredCampaign {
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

export interface StoredBioPage {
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

export interface StoredBioSlug {
  slug: string;
  bioId: string;
  workspaceId: string;
  createdAt: string;
}

export interface CreateLinkRecordInput {
  id: string;
  workspaceId: string;
  alias: string;
  destinationUrl: string;
  title?: string;
  campaignId?: string;
  utmDefaults?: UtmParams;
  expiresAt?: string | null;
  passwordHash?: string;
  qrEnabled: boolean;
  qrConfig?: QrConfig;
  isActive: boolean;
  nowIso: string;
}

export interface UpdateLinkRecordPatch {
  destinationUrl?: string;
  alias?: string;
  title?: string | null;
  campaignId?: string | null;
  utmDefaults?: UtmParams | null;
  expiresAt?: string | null;
  passwordHash?: string | null;
  qrEnabled?: boolean;
  qrConfig?: QrConfig | null;
  isActive?: boolean;
  nowIso: string;
}

export interface ListLinksFilter {
  q?: string;
  campaignId?: string;
}

export interface CreateCampaignRecordInput {
  id: string;
  workspaceId: string;
  name: string;
  description?: string;
  defaultUtm: UtmParams;
  nowIso: string;
}

export interface UpdateCampaignRecordPatch {
  name?: string;
  description?: string | null;
  defaultUtm?: UtmParams;
  nowIso: string;
}

export interface UpsertBioPageRecordItem {
  id?: string;
  label: string;
  url: string;
  linkId?: string;
  order: number;
  isActive: boolean;
}

export interface UpsertBioPageRecordInput {
  bioId: string;
  targetBioId?: string;
  createNew?: boolean;
  workspaceId: string;
  slug: string;
  title: string;
  bio: string;
  theme: BioTheme;
  accentColor: string;
  avatarType?: BioAvatarType;
  avatarValue?: string;
  items: UpsertBioPageRecordItem[];
  nowIso: string;
}

export interface QueryClickEventsInput {
  workspaceId: string;
  startIso: string;
  endIso: string;
  linkId?: string;
  campaignId?: string;
}

export interface StorageRepository {
  readonly driver: 'firestore' | 'memory';

  // Workspaces
  createWorkspace(input: {
    id: string;
    name: string;
    normalizedName: string;
    nowIso: string;
  }): Promise<StoredWorkspace>;
  getWorkspaceById(workspaceId: string): Promise<StoredWorkspace | null>;
  getWorkspaceByNormalizedName(normalizedName: string): Promise<StoredWorkspace | null>;

  // Links & Aliases
  aliasExists(alias: string): Promise<boolean>;
  createLink(input: CreateLinkRecordInput): Promise<StoredLink>;
  getLinkById(linkId: string): Promise<StoredLink | null>;
  getAliasRecord(alias: string): Promise<StoredAlias | null>;
  listLinks(workspaceId: string, filter?: ListLinksFilter): Promise<StoredLink[]>;
  updateLink(
    workspaceId: string,
    linkId: string,
    patch: UpdateLinkRecordPatch,
  ): Promise<StoredLink>;
  deleteLink(workspaceId: string, linkId: string): Promise<void>;
  incrementLinkClick(linkId: string, campaignId?: string): Promise<void>;

  // Campaigns
  createCampaign(input: CreateCampaignRecordInput): Promise<StoredCampaign>;
  getCampaignById(campaignId: string): Promise<StoredCampaign | null>;
  listCampaigns(workspaceId: string): Promise<StoredCampaign[]>;
  updateCampaign(
    workspaceId: string,
    campaignId: string,
    patch: UpdateCampaignRecordPatch,
  ): Promise<StoredCampaign>;
  deleteCampaign(workspaceId: string, campaignId: string): Promise<void>;

  // Bio Pages
  getBioPageByWorkspaceId(workspaceId: string): Promise<StoredBioPage | null>;
  listBioPagesByWorkspaceId(workspaceId: string): Promise<StoredBioPage[]>;
  getBioPageBySlug(slug: string): Promise<StoredBioPage | null>;
  upsertBioPage(input: UpsertBioPageRecordInput): Promise<StoredBioPage>;
  deleteBioPage(workspaceId: string, bioId: string): Promise<void>;
  incrementBioView(bioId: string): Promise<StoredBioPage | null>;
  incrementBioItemClick(
    bioId: string,
    itemId: string,
  ): Promise<{ bioPage: StoredBioPage; item: BioLinkItem; linkedCampaignId?: string } | null>;

  // Telemetry & Analytics
  recordClickEvent(event: ClickEventRecord): Promise<void>;
  queryClickEvents(input: QueryClickEventsInput): Promise<ClickEventRecord[]>;
}
