import { randomUUID } from 'node:crypto';
import type { BioLinkItem, ClickEventRecord } from '@/shared/types';
import { ConflictError, ForbiddenError, NotFoundError } from '../services/errors';
import type {
  CreateCampaignRecordInput,
  CreateLinkRecordInput,
  ListLinksFilter,
  QueryClickEventsInput,
  StorageRepository,
  StoredAlias,
  StoredBioPage,
  StoredBioSlug,
  StoredCampaign,
  StoredLink,
  StoredWorkspace,
  StoredWorkspaceName,
  UpdateCampaignRecordPatch,
  UpdateLinkRecordPatch,
  UpsertBioPageRecordInput,
} from './types';

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (
    value !== null &&
    typeof value === 'object' &&
    Object.getPrototypeOf(value) === Object.prototype
  ) {
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (entry === undefined) continue;
      result[key] = stripUndefined(entry);
    }
    return result as T;
  }
  return value;
}

function clone<T>(value: T): T {
  return stripUndefined(structuredClone(value));
}

export class MemoryRepository implements StorageRepository {
  readonly driver = 'memory' as const;

  private workspaces = new Map<string, StoredWorkspace>();
  private workspaceNames = new Map<string, StoredWorkspaceName>();
  private links = new Map<string, StoredLink>();
  private aliases = new Map<string, StoredAlias>();
  private campaigns = new Map<string, StoredCampaign>();
  private bioPages = new Map<string, StoredBioPage>();
  private bioSlugs = new Map<string, StoredBioSlug>();
  private clickEvents: ClickEventRecord[] = [];

  clear(): void {
    this.workspaces.clear();
    this.workspaceNames.clear();
    this.links.clear();
    this.aliases.clear();
    this.campaigns.clear();
    this.bioPages.clear();
    this.bioSlugs.clear();
    this.clickEvents = [];
  }

  exportState() {
    return {
      workspaces: Array.from(this.workspaces.entries()),
      workspaceNames: Array.from(this.workspaceNames.entries()),
      links: Array.from(this.links.entries()),
      aliases: Array.from(this.aliases.entries()),
      campaigns: Array.from(this.campaigns.entries()),
      bioPages: Array.from(this.bioPages.entries()),
      bioSlugs: Array.from(this.bioSlugs.entries()),
      clickEvents: this.clickEvents,
    };
  }

  importState(raw: ReturnType<MemoryRepository['exportState']>): void {
    if (raw.workspaces) this.workspaces = new Map(raw.workspaces);
    if (raw.workspaceNames) this.workspaceNames = new Map(raw.workspaceNames);
    if (raw.links) this.links = new Map(raw.links);
    if (raw.aliases) this.aliases = new Map(raw.aliases);
    if (raw.campaigns) this.campaigns = new Map(raw.campaigns);
    if (raw.bioPages) this.bioPages = new Map(raw.bioPages);
    if (raw.bioSlugs) this.bioSlugs = new Map(raw.bioSlugs);
    if (raw.clickEvents) this.clickEvents = raw.clickEvents;
  }

  async createWorkspace(input: {
    id: string;
    name: string;
    normalizedName: string;
    nowIso: string;
  }): Promise<StoredWorkspace> {
    if (this.workspaceNames.has(input.normalizedName)) {
      throw new ConflictError('A workspace with this name already exists.');
    }

    const workspace: StoredWorkspace = {
      id: input.id,
      name: input.name,
      normalizedName: input.normalizedName,
      createdAt: input.nowIso,
      updatedAt: input.nowIso,
      schemaVersion: 1,
    };

    this.workspaceNames.set(input.normalizedName, {
      workspaceId: input.id,
      normalizedName: input.normalizedName,
      createdAt: input.nowIso,
    });
    this.workspaces.set(input.id, workspace);

    return clone(workspace);
  }

  async getWorkspaceById(workspaceId: string): Promise<StoredWorkspace | null> {
    const ws = this.workspaces.get(workspaceId);
    return ws ? clone(ws) : null;
  }

  async getWorkspaceByNormalizedName(
    normalizedName: string,
  ): Promise<StoredWorkspace | null> {
    const nameRecord = this.workspaceNames.get(normalizedName);
    if (!nameRecord) return null;
    const ws = this.workspaces.get(nameRecord.workspaceId);
    return ws ? clone(ws) : null;
  }

  async aliasExists(alias: string): Promise<boolean> {
    return this.aliases.has(alias);
  }

  async createLink(input: CreateLinkRecordInput): Promise<StoredLink> {
    if (this.aliases.has(input.alias)) {
      throw new ConflictError(`The alias "${input.alias}" is already in use.`);
    }

    if (input.campaignId) {
      const campaign = this.campaigns.get(input.campaignId);
      if (!campaign) {
        throw new NotFoundError('Campaign not found.');
      }
      if (campaign.workspaceId !== input.workspaceId) {
        throw new ForbiddenError('Campaign does not belong to this workspace.');
      }
      campaign.linkCount += 1;
      campaign.updatedAt = input.nowIso;
    }

    const link: StoredLink = stripUndefined({
      id: input.id,
      workspaceId: input.workspaceId,
      alias: input.alias,
      destinationUrl: input.destinationUrl,
      title: input.title,
      campaignId: input.campaignId,
      utmDefaults: input.utmDefaults ? clone(input.utmDefaults) : undefined,
      expiresAt: input.expiresAt,
      passwordHash: input.passwordHash,
      qrEnabled: input.qrEnabled,
      qrConfig: input.qrConfig ? clone(input.qrConfig) : undefined,
      isActive: input.isActive,
      clickCount: 0,
      createdAt: input.nowIso,
      updatedAt: input.nowIso,
    });

    const aliasRecord: StoredAlias = stripUndefined({
      alias: input.alias,
      linkId: input.id,
      workspaceId: input.workspaceId,
      destinationUrl: input.destinationUrl,
      expiresAt: input.expiresAt,
      passwordHash: input.passwordHash,
      isActive: input.isActive,
      campaignId: input.campaignId,
      utmDefaults: input.utmDefaults ? clone(input.utmDefaults) : undefined,
    });

    this.links.set(link.id, link);
    this.aliases.set(aliasRecord.alias, aliasRecord);

    return clone(link);
  }

  async getLinkById(linkId: string): Promise<StoredLink | null> {
    const link = this.links.get(linkId);
    return link ? clone(link) : null;
  }

  async getAliasRecord(alias: string): Promise<StoredAlias | null> {
    const record = this.aliases.get(alias);
    return record ? clone(record) : null;
  }

  async listLinks(workspaceId: string, filter?: ListLinksFilter): Promise<StoredLink[]> {
    const query = filter?.q?.trim().toLowerCase();
    const campaignId = filter?.campaignId?.trim();

    const results: StoredLink[] = [];
    for (const link of this.links.values()) {
      if (link.workspaceId !== workspaceId) continue;
      if (campaignId && link.campaignId !== campaignId) continue;
      if (query) {
        const matches =
          link.alias.toLowerCase().includes(query) ||
          link.destinationUrl.toLowerCase().includes(query) ||
          (link.title ? link.title.toLowerCase().includes(query) : false);
        if (!matches) continue;
      }
      results.push(clone(link));
    }

    results.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return results;
  }

  async updateLink(
    workspaceId: string,
    linkId: string,
    patch: UpdateLinkRecordPatch,
  ): Promise<StoredLink> {
    const existing = this.links.get(linkId);
    if (!existing) {
      throw new NotFoundError('Link not found.');
    }
    if (existing.workspaceId !== workspaceId) {
      throw new ForbiddenError('You do not have permission to update this link.');
    }

    const nextAlias = patch.alias ?? existing.alias;
    if (nextAlias !== existing.alias && this.aliases.has(nextAlias)) {
      throw new ConflictError(`The alias "${nextAlias}" is already in use.`);
    }

    const nextCampaignId =
      patch.campaignId === undefined
        ? existing.campaignId
        : patch.campaignId === null
          ? undefined
          : patch.campaignId;

    if (nextCampaignId !== existing.campaignId) {
      if (nextCampaignId) {
        const nextCamp = this.campaigns.get(nextCampaignId);
        if (!nextCamp) {
          throw new NotFoundError('Campaign not found.');
        }
        if (nextCamp.workspaceId !== workspaceId) {
          throw new ForbiddenError('Campaign does not belong to this workspace.');
        }
        nextCamp.linkCount += 1;
        nextCamp.updatedAt = patch.nowIso;
      }
      if (existing.campaignId) {
        const oldCamp = this.campaigns.get(existing.campaignId);
        if (oldCamp) {
          oldCamp.linkCount = Math.max(0, oldCamp.linkCount - 1);
          oldCamp.updatedAt = patch.nowIso;
        }
      }
    }

    const updated: StoredLink = {
      id: existing.id,
      workspaceId: existing.workspaceId,
      alias: nextAlias,
      destinationUrl: patch.destinationUrl ?? existing.destinationUrl,
      qrEnabled: patch.qrEnabled ?? existing.qrEnabled,
      isActive: patch.isActive ?? existing.isActive,
      clickCount: existing.clickCount,
      createdAt: existing.createdAt,
      updatedAt: patch.nowIso,
    };

    const nextTitle = patch.title === undefined ? existing.title : patch.title ?? undefined;
    if (nextTitle !== undefined) updated.title = nextTitle;

    if (nextCampaignId !== undefined) updated.campaignId = nextCampaignId;

    const nextUtm =
      patch.utmDefaults === undefined
        ? existing.utmDefaults
        : patch.utmDefaults === null
          ? undefined
          : clone(patch.utmDefaults);
    if (nextUtm !== undefined) updated.utmDefaults = nextUtm;

    const nextExpiresAt =
      patch.expiresAt === undefined ? existing.expiresAt : patch.expiresAt;
    if (nextExpiresAt !== undefined) updated.expiresAt = nextExpiresAt;

    const nextPasswordHash =
      patch.passwordHash === undefined
        ? existing.passwordHash
        : patch.passwordHash === null
          ? undefined
          : patch.passwordHash;
    if (nextPasswordHash !== undefined) updated.passwordHash = nextPasswordHash;

    const nextQrConfig =
      patch.qrConfig === undefined
        ? existing.qrConfig
        : patch.qrConfig === null
          ? undefined
          : clone(patch.qrConfig);
    if (nextQrConfig !== undefined) updated.qrConfig = nextQrConfig;

    if (nextAlias !== existing.alias) {
      this.aliases.delete(existing.alias);
    }

    const nextAliasRecord: StoredAlias = {
      alias: updated.alias,
      linkId: updated.id,
      workspaceId: updated.workspaceId,
      destinationUrl: updated.destinationUrl,
      isActive: updated.isActive,
      ...(updated.expiresAt !== undefined ? { expiresAt: updated.expiresAt } : {}),
      ...(updated.passwordHash !== undefined
        ? { passwordHash: updated.passwordHash }
        : {}),
      ...(updated.campaignId !== undefined ? { campaignId: updated.campaignId } : {}),
      ...(updated.utmDefaults !== undefined
        ? { utmDefaults: clone(updated.utmDefaults) }
        : {}),
    };

    this.links.set(updated.id, stripUndefined(updated));
    this.aliases.set(updated.alias, stripUndefined(nextAliasRecord));

    return clone(updated);
  }

  async deleteLink(workspaceId: string, linkId: string): Promise<void> {
    const existing = this.links.get(linkId);
    if (!existing) {
      throw new NotFoundError('Link not found.');
    }
    if (existing.workspaceId !== workspaceId) {
      throw new ForbiddenError('You do not have permission to delete this link.');
    }

    if (existing.campaignId) {
      const campaign = this.campaigns.get(existing.campaignId);
      if (campaign) {
        campaign.linkCount = Math.max(0, campaign.linkCount - 1);
      }
    }

    this.links.delete(linkId);
    this.aliases.delete(existing.alias);
  }

  async incrementLinkClick(linkId: string, campaignId?: string): Promise<void> {
    const link = this.links.get(linkId);
    if (link) {
      link.clickCount += 1;
    }
    const targetCampaignId = campaignId ?? link?.campaignId;
    if (targetCampaignId) {
      const campaign = this.campaigns.get(targetCampaignId);
      if (campaign) {
        campaign.clickCount += 1;
      }
    }
  }

  async createCampaign(input: CreateCampaignRecordInput): Promise<StoredCampaign> {
    const campaign: StoredCampaign = stripUndefined({
      id: input.id,
      workspaceId: input.workspaceId,
      name: input.name,
      description: input.description,
      defaultUtm: clone(input.defaultUtm),
      linkCount: 0,
      clickCount: 0,
      createdAt: input.nowIso,
      updatedAt: input.nowIso,
    });
    this.campaigns.set(campaign.id, campaign);
    return clone(campaign);
  }

  async getCampaignById(campaignId: string): Promise<StoredCampaign | null> {
    const campaign = this.campaigns.get(campaignId);
    return campaign ? clone(campaign) : null;
  }

  async listCampaigns(workspaceId: string): Promise<StoredCampaign[]> {
    const results: StoredCampaign[] = [];
    for (const campaign of this.campaigns.values()) {
      if (campaign.workspaceId === workspaceId) {
        results.push(clone(campaign));
      }
    }
    results.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return results;
  }

  async updateCampaign(
    workspaceId: string,
    campaignId: string,
    patch: UpdateCampaignRecordPatch,
  ): Promise<StoredCampaign> {
    const existing = this.campaigns.get(campaignId);
    if (!existing) {
      throw new NotFoundError('Campaign not found.');
    }
    if (existing.workspaceId !== workspaceId) {
      throw new ForbiddenError('You do not have permission to update this campaign.');
    }

    const updated: StoredCampaign = {
      id: existing.id,
      workspaceId: existing.workspaceId,
      name: patch.name ?? existing.name,
      defaultUtm:
        patch.defaultUtm !== undefined ? clone(patch.defaultUtm) : existing.defaultUtm,
      linkCount: existing.linkCount,
      clickCount: existing.clickCount,
      createdAt: existing.createdAt,
      updatedAt: patch.nowIso,
    };

    const nextDesc =
      patch.description === undefined
        ? existing.description
        : patch.description === null
          ? undefined
          : patch.description;
    if (nextDesc !== undefined) {
      updated.description = nextDesc;
    }

    this.campaigns.set(campaignId, stripUndefined(updated));
    return clone(updated);
  }

  async deleteCampaign(workspaceId: string, campaignId: string): Promise<void> {
    const existing = this.campaigns.get(campaignId);
    if (!existing) {
      throw new NotFoundError('Campaign not found.');
    }
    if (existing.workspaceId !== workspaceId) {
      throw new ForbiddenError('You do not have permission to delete this campaign.');
    }

    this.campaigns.delete(campaignId);

    for (const link of this.links.values()) {
      if (link.workspaceId === workspaceId && link.campaignId === campaignId) {
        delete link.campaignId;
        const aliasRecord = this.aliases.get(link.alias);
        if (aliasRecord) {
          delete aliasRecord.campaignId;
        }
      }
    }
  }

  async listBioPagesByWorkspaceId(workspaceId: string): Promise<StoredBioPage[]> {
    const list: StoredBioPage[] = [];
    for (const bio of this.bioPages.values()) {
      if (bio.workspaceId === workspaceId) {
        list.push(clone(bio));
      }
    }
    return list.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }

  async getBioPageByWorkspaceId(workspaceId: string): Promise<StoredBioPage | null> {
    const list = await this.listBioPagesByWorkspaceId(workspaceId);
    return list[0] ?? null;
  }

  async getBioPageBySlug(slug: string): Promise<StoredBioPage | null> {
    const slugRecord = this.bioSlugs.get(slug);
    if (!slugRecord) return null;
    const bio = this.bioPages.get(slugRecord.bioId);
    return bio ? clone(bio) : null;
  }

  async upsertBioPage(input: UpsertBioPageRecordInput): Promise<StoredBioPage> {
    let existing: StoredBioPage | undefined;
    if (input.targetBioId) {
      const target = this.bioPages.get(input.targetBioId);
      if (target && target.workspaceId === input.workspaceId) {
        existing = target;
      }
    } else if (!input.createNew) {
      for (const bio of this.bioPages.values()) {
        if (bio.workspaceId === input.workspaceId) {
          existing = bio;
          break;
        }
      }
    }

    const existingSlug = this.bioSlugs.get(input.slug);
    if (
      existingSlug &&
      (existingSlug.workspaceId !== input.workspaceId ||
        (existing ? existingSlug.bioId !== existing.id : true))
    ) {
      throw new ConflictError(`The bio slug "${input.slug}" is already taken.`);
    }

    for (const item of input.items) {
      if (item.linkId) {
        const linked = this.links.get(item.linkId);
        if (!linked) {
          throw new NotFoundError(`Linked short URL "${item.linkId}" was not found.`);
        }
        if (linked.workspaceId !== input.workspaceId) {
          throw new ForbiddenError('Cannot attach a short link from another workspace.');
        }
      }
    }

    const existingClicksById = new Map<string, number>();
    if (existing) {
      for (const item of existing.items) {
        existingClicksById.set(item.id, item.clickCount);
      }
    }

    const items: BioLinkItem[] = input.items
      .map((item) => {
        const itemId = item.id || randomUUID();
        return {
          id: itemId,
          label: item.label,
          url: item.url,
          ...(item.linkId ? { linkId: item.linkId } : {}),
          order: item.order,
          isActive: item.isActive,
          clickCount: existingClicksById.get(itemId) ?? 0,
        };
      })
      .sort((a, b) => a.order - b.order);

    if (existing && existing.slug !== input.slug) {
      this.bioSlugs.delete(existing.slug);
    }

    const bioId = existing ? existing.id : input.bioId;
    const stored: StoredBioPage = {
      id: bioId,
      workspaceId: input.workspaceId,
      slug: input.slug,
      title: input.title,
      bio: input.bio,
      theme: input.theme,
      accentColor: input.accentColor,
      avatarType: input.avatarType,
      avatarValue: input.avatarValue,
      items,
      viewCount: existing ? existing.viewCount : 0,
      createdAt: existing ? existing.createdAt : input.nowIso,
      updatedAt: input.nowIso,
    };

    this.bioPages.set(bioId, stored);
    this.bioSlugs.set(input.slug, {
      slug: input.slug,
      bioId,
      workspaceId: input.workspaceId,
      createdAt: existing && existing.slug === input.slug ? existing.createdAt : input.nowIso,
    });

    return clone(stored);
  }

  async deleteBioPage(workspaceId: string, bioId: string): Promise<void> {
    const existing = this.bioPages.get(bioId);
    if (!existing) {
      throw new NotFoundError('Bio page not found.');
    }
    if (existing.workspaceId !== workspaceId) {
      throw new ForbiddenError('Bio page does not belong to the active workspace.');
    }
    this.bioPages.delete(bioId);
    this.bioSlugs.delete(existing.slug);
  }

  async incrementBioView(bioId: string): Promise<StoredBioPage | null> {
    const bio = this.bioPages.get(bioId);
    if (!bio) return null;
    bio.viewCount += 1;
    return clone(bio);
  }

  async incrementBioItemClick(
    bioId: string,
    itemId: string,
  ): Promise<{ bioPage: StoredBioPage; item: BioLinkItem; linkedCampaignId?: string } | null> {
    const bio = this.bioPages.get(bioId);
    if (!bio) return null;

    const item = bio.items.find((entry) => entry.id === itemId && entry.isActive);
    if (!item) return null;

    item.clickCount += 1;

    let linkedCampaignId: string | undefined;
    if (item.linkId) {
      const link = this.links.get(item.linkId);
      if (link && link.workspaceId === bio.workspaceId) {
        link.clickCount += 1;
        linkedCampaignId = link.campaignId;
        if (link.campaignId) {
          const campaign = this.campaigns.get(link.campaignId);
          if (campaign) {
            campaign.clickCount += 1;
          }
        }
      }
    }

    return {
      bioPage: clone(bio),
      item: clone(item),
      linkedCampaignId,
    };
  }

  async recordClickEvent(event: ClickEventRecord): Promise<void> {
    this.clickEvents.push(clone(event));
  }

  async queryClickEvents(input: QueryClickEventsInput): Promise<ClickEventRecord[]> {
    const results: ClickEventRecord[] = [];
    for (const event of this.clickEvents) {
      if (event.workspaceId !== input.workspaceId) continue;
      if (event.timestamp < input.startIso || event.timestamp > input.endIso) continue;
      if (input.linkId && event.linkId !== input.linkId) continue;
      if (input.campaignId && event.campaignId !== input.campaignId) continue;
      results.push(clone(event));
    }
    results.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    return results;
  }
}
