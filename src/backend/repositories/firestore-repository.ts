import { randomUUID } from 'node:crypto';
import { FieldValue, type Firestore } from 'firebase-admin/firestore';
import type { BioLinkItem, ClickEventRecord } from '@/shared/types';
import { getFirestoreAdmin } from '../db/firestore-admin';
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

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) continue;
    if (
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.getPrototypeOf(value) === Object.prototype
    ) {
      result[key] = stripUndefined(value as Record<string, unknown>);
    } else if (Array.isArray(value)) {
      result[key] = value.map((item) =>
        item !== null &&
        typeof item === 'object' &&
        !Array.isArray(item) &&
        Object.getPrototypeOf(item) === Object.prototype
          ? stripUndefined(item as Record<string, unknown>)
          : item,
      );
    } else {
      result[key] = value;
    }
  }
  return result as T;
}

export class FirestoreAdminRepository implements StorageRepository {
  readonly driver = 'firestore' as const;
  private readonly dbOverride?: Firestore;

  constructor(db?: Firestore) {
    this.dbOverride = db;
  }

  private get db(): Firestore {
    return this.dbOverride ?? getFirestoreAdmin();
  }

  private workspacesCol() {
    return this.db.collection('workspaces');
  }

  private workspaceNamesCol() {
    return this.db.collection('workspaceNames');
  }

  private linksCol() {
    return this.db.collection('links');
  }

  private aliasesCol() {
    return this.db.collection('aliases');
  }

  private campaignsCol() {
    return this.db.collection('campaigns');
  }

  private bioPagesCol() {
    return this.db.collection('bioPages');
  }

  private bioSlugsCol() {
    return this.db.collection('bioSlugs');
  }

  private clickEventsCol() {
    return this.db.collection('clickEvents');
  }

  async createWorkspace(input: {
    id: string;
    name: string;
    normalizedName: string;
    nowIso: string;
  }): Promise<StoredWorkspace> {
    const workspaceRef = this.workspacesCol().doc(input.id);
    const nameRef = this.workspaceNamesCol().doc(input.normalizedName);

    const workspace: StoredWorkspace = {
      id: input.id,
      name: input.name,
      normalizedName: input.normalizedName,
      createdAt: input.nowIso,
      updatedAt: input.nowIso,
      schemaVersion: 1,
    };

    const nameRecord: StoredWorkspaceName = {
      workspaceId: input.id,
      normalizedName: input.normalizedName,
      createdAt: input.nowIso,
    };

    await this.db.runTransaction(async (tx) => {
      const existingName = await tx.get(nameRef);
      if (existingName.exists) {
        throw new ConflictError('A workspace with this name already exists.');
      }
      tx.create(nameRef, nameRecord);
      tx.create(workspaceRef, workspace);
    });

    return workspace;
  }

  async getWorkspaceById(workspaceId: string): Promise<StoredWorkspace | null> {
    const snap = await this.workspacesCol().doc(workspaceId).get();
    if (!snap.exists) return null;
    return snap.data() as StoredWorkspace;
  }

  async getWorkspaceByNormalizedName(
    normalizedName: string,
  ): Promise<StoredWorkspace | null> {
    const nameSnap = await this.workspaceNamesCol().doc(normalizedName).get();
    if (!nameSnap.exists) return null;
    const { workspaceId } = nameSnap.data() as StoredWorkspaceName;
    return this.getWorkspaceById(workspaceId);
  }

  async aliasExists(alias: string): Promise<boolean> {
    const snap = await this.aliasesCol().doc(alias).get();
    return snap.exists;
  }

  async createLink(input: CreateLinkRecordInput): Promise<StoredLink> {
    const linkRef = this.linksCol().doc(input.id);
    const aliasRef = this.aliasesCol().doc(input.alias);
    const campaignRef = input.campaignId
      ? this.campaignsCol().doc(input.campaignId)
      : null;

    const link: StoredLink = stripUndefined({
      id: input.id,
      workspaceId: input.workspaceId,
      alias: input.alias,
      destinationUrl: input.destinationUrl,
      title: input.title,
      campaignId: input.campaignId,
      utmDefaults: input.utmDefaults,
      expiresAt: input.expiresAt,
      passwordHash: input.passwordHash,
      qrEnabled: input.qrEnabled,
      qrConfig: input.qrConfig,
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
      utmDefaults: input.utmDefaults,
    });

    await this.db.runTransaction(async (tx) => {
      const aliasSnap = await tx.get(aliasRef);
      const campaignSnap = campaignRef ? await tx.get(campaignRef) : null;

      if (aliasSnap.exists) {
        throw new ConflictError(`The alias "${input.alias}" is already in use.`);
      }

      if (campaignRef && campaignSnap) {
        if (!campaignSnap.exists) {
          throw new NotFoundError('Campaign not found.');
        }
        const campaignData = campaignSnap.data() as StoredCampaign;
        if (campaignData.workspaceId !== input.workspaceId) {
          throw new ForbiddenError('Campaign does not belong to this workspace.');
        }
        tx.update(campaignRef, {
          linkCount: FieldValue.increment(1),
          updatedAt: input.nowIso,
        });
      }

      tx.create(aliasRef, aliasRecord);
      tx.create(linkRef, link);
    });

    return link;
  }

  async getLinkById(linkId: string): Promise<StoredLink | null> {
    const snap = await this.linksCol().doc(linkId).get();
    if (!snap.exists) return null;
    return snap.data() as StoredLink;
  }

  async getAliasRecord(alias: string): Promise<StoredAlias | null> {
    const snap = await this.aliasesCol().doc(alias).get();
    if (!snap.exists) return null;
    return snap.data() as StoredAlias;
  }

  async listLinks(workspaceId: string, filter?: ListLinksFilter): Promise<StoredLink[]> {
    const campaignId = filter?.campaignId?.trim();
    const queryText = filter?.q?.trim().toLowerCase();

    let query = this.linksCol().where('workspaceId', '==', workspaceId);
    if (campaignId) {
      query = query.where('campaignId', '==', campaignId);
    }
    const snap = await query.orderBy('createdAt', 'desc').get();

    const items = snap.docs.map((doc) => doc.data() as StoredLink);
    if (!queryText) return items;

    return items.filter(
      (link) =>
        link.alias.toLowerCase().includes(queryText) ||
        link.destinationUrl.toLowerCase().includes(queryText) ||
        (link.title ? link.title.toLowerCase().includes(queryText) : false),
    );
  }

  async updateLink(
    workspaceId: string,
    linkId: string,
    patch: UpdateLinkRecordPatch,
  ): Promise<StoredLink> {
    const linkRef = this.linksCol().doc(linkId);

    return this.db.runTransaction(async (tx) => {
      const linkSnap = await tx.get(linkRef);
      if (!linkSnap.exists) {
        throw new NotFoundError('Link not found.');
      }

      const existing = linkSnap.data() as StoredLink;
      if (existing.workspaceId !== workspaceId) {
        throw new ForbiddenError('You do not have permission to update this link.');
      }

      const nextAlias = patch.alias ?? existing.alias;
      const aliasChanged = nextAlias !== existing.alias;
      const newAliasRef = this.aliasesCol().doc(nextAlias);
      const oldAliasRef = this.aliasesCol().doc(existing.alias);

      const nextCampaignId =
        patch.campaignId === undefined
          ? existing.campaignId
          : patch.campaignId === null
            ? undefined
            : patch.campaignId;
      const campaignChanged = nextCampaignId !== existing.campaignId;

      const newCampRef =
        campaignChanged && nextCampaignId
          ? this.campaignsCol().doc(nextCampaignId)
          : null;
      const oldCampRef =
        campaignChanged && existing.campaignId
          ? this.campaignsCol().doc(existing.campaignId)
          : null;

      // Perform all reads before any writes
      const newAliasSnap = aliasChanged ? await tx.get(newAliasRef) : null;
      const newCampSnap = newCampRef ? await tx.get(newCampRef) : null;
      const oldCampSnap = oldCampRef ? await tx.get(oldCampRef) : null;

      if (aliasChanged && newAliasSnap?.exists) {
        throw new ConflictError(`The alias "${nextAlias}" is already in use.`);
      }

      if (newCampRef && newCampSnap) {
        if (!newCampSnap.exists) {
          throw new NotFoundError('Campaign not found.');
        }
        const newCampData = newCampSnap.data() as StoredCampaign;
        if (newCampData.workspaceId !== workspaceId) {
          throw new ForbiddenError('Campaign does not belong to this workspace.');
        }
      }

      const updated: StoredLink = stripUndefined({
        id: existing.id,
        workspaceId: existing.workspaceId,
        alias: nextAlias,
        destinationUrl: patch.destinationUrl ?? existing.destinationUrl,
        title: patch.title === undefined ? existing.title : patch.title ?? undefined,
        campaignId: nextCampaignId,
        utmDefaults:
          patch.utmDefaults === undefined
            ? existing.utmDefaults
            : patch.utmDefaults === null
              ? undefined
              : patch.utmDefaults,
        expiresAt: patch.expiresAt === undefined ? existing.expiresAt : patch.expiresAt,
        passwordHash:
          patch.passwordHash === undefined
            ? existing.passwordHash
            : patch.passwordHash === null
              ? undefined
              : patch.passwordHash,
        qrEnabled: patch.qrEnabled ?? existing.qrEnabled,
        qrConfig:
          patch.qrConfig === undefined
            ? existing.qrConfig
            : patch.qrConfig === null
              ? undefined
              : patch.qrConfig,
        isActive: patch.isActive ?? existing.isActive,
        clickCount: existing.clickCount,
        createdAt: existing.createdAt,
        updatedAt: patch.nowIso,
      });

      const nextAliasRecord: StoredAlias = stripUndefined({
        alias: updated.alias,
        linkId: updated.id,
        workspaceId: updated.workspaceId,
        destinationUrl: updated.destinationUrl,
        expiresAt: updated.expiresAt,
        passwordHash: updated.passwordHash,
        isActive: updated.isActive,
        campaignId: updated.campaignId,
        utmDefaults: updated.utmDefaults,
      });

      if (newCampRef) {
        tx.update(newCampRef, {
          linkCount: FieldValue.increment(1),
          updatedAt: patch.nowIso,
        });
      }

      if (oldCampRef && oldCampSnap?.exists) {
        const oldData = oldCampSnap.data() as StoredCampaign;
        tx.update(oldCampRef, {
          linkCount: Math.max(0, (oldData.linkCount ?? 0) - 1),
          updatedAt: patch.nowIso,
        });
      }

      if (aliasChanged) {
        tx.delete(oldAliasRef);
      }

      tx.set(newAliasRef, nextAliasRecord);
      tx.set(linkRef, updated);

      return updated;
    });
  }

  async deleteLink(workspaceId: string, linkId: string): Promise<void> {
    const linkRef = this.linksCol().doc(linkId);

    await this.db.runTransaction(async (tx) => {
      const linkSnap = await tx.get(linkRef);
      if (!linkSnap.exists) {
        throw new NotFoundError('Link not found.');
      }

      const existing = linkSnap.data() as StoredLink;
      if (existing.workspaceId !== workspaceId) {
        throw new ForbiddenError('You do not have permission to delete this link.');
      }

      const aliasRef = this.aliasesCol().doc(existing.alias);
      const campRef = existing.campaignId
        ? this.campaignsCol().doc(existing.campaignId)
        : null;
      const campSnap = campRef ? await tx.get(campRef) : null;

      if (campRef && campSnap?.exists) {
        const campData = campSnap.data() as StoredCampaign;
        tx.update(campRef, {
          linkCount: Math.max(0, (campData.linkCount ?? 0) - 1),
        });
      }

      tx.delete(aliasRef);
      tx.delete(linkRef);
    });
  }

  async incrementLinkClick(linkId: string, campaignId?: string): Promise<void> {
    const linkRef = this.linksCol().doc(linkId);

    await this.db.runTransaction(async (tx) => {
      const linkSnap = await tx.get(linkRef);
      if (!linkSnap.exists) return;

      const linkData = linkSnap.data() as StoredLink;
      const resolvedCampaignId = campaignId ?? linkData.campaignId;
      const campRef = resolvedCampaignId
        ? this.campaignsCol().doc(resolvedCampaignId)
        : null;
      const campSnap = campRef ? await tx.get(campRef) : null;

      tx.update(linkRef, {
        clickCount: FieldValue.increment(1),
      });

      if (campRef && campSnap?.exists) {
        tx.update(campRef, {
          clickCount: FieldValue.increment(1),
        });
      }
    });
  }

  async createCampaign(input: CreateCampaignRecordInput): Promise<StoredCampaign> {
    const campaignRef = this.campaignsCol().doc(input.id);
    const campaign: StoredCampaign = stripUndefined({
      id: input.id,
      workspaceId: input.workspaceId,
      name: input.name,
      description: input.description,
      defaultUtm: input.defaultUtm,
      linkCount: 0,
      clickCount: 0,
      createdAt: input.nowIso,
      updatedAt: input.nowIso,
    });
    await campaignRef.create(campaign);
    return campaign;
  }

  async getCampaignById(campaignId: string): Promise<StoredCampaign | null> {
    const snap = await this.campaignsCol().doc(campaignId).get();
    if (!snap.exists) return null;
    return snap.data() as StoredCampaign;
  }

  async listCampaigns(workspaceId: string): Promise<StoredCampaign[]> {
    const snap = await this.campaignsCol()
      .where('workspaceId', '==', workspaceId)
      .orderBy('createdAt', 'desc')
      .get();
    return snap.docs.map((doc) => doc.data() as StoredCampaign);
  }

  async updateCampaign(
    workspaceId: string,
    campaignId: string,
    patch: UpdateCampaignRecordPatch,
  ): Promise<StoredCampaign> {
    const campaignRef = this.campaignsCol().doc(campaignId);

    return this.db.runTransaction(async (tx) => {
      const snap = await tx.get(campaignRef);
      if (!snap.exists) {
        throw new NotFoundError('Campaign not found.');
      }

      const existing = snap.data() as StoredCampaign;
      if (existing.workspaceId !== workspaceId) {
        throw new ForbiddenError('You do not have permission to update this campaign.');
      }

      const updated: StoredCampaign = stripUndefined({
        id: existing.id,
        workspaceId: existing.workspaceId,
        name: patch.name ?? existing.name,
        description:
          patch.description === undefined
            ? existing.description
            : patch.description === null
              ? undefined
              : patch.description,
        defaultUtm: patch.defaultUtm ?? existing.defaultUtm,
        linkCount: existing.linkCount,
        clickCount: existing.clickCount,
        createdAt: existing.createdAt,
        updatedAt: patch.nowIso,
      });

      tx.set(campaignRef, updated);
      return updated;
    });
  }

  async deleteCampaign(workspaceId: string, campaignId: string): Promise<void> {
    const campaignRef = this.campaignsCol().doc(campaignId);

    await this.db.runTransaction(async (tx) => {
      const campSnap = await tx.get(campaignRef);
      if (!campSnap.exists) {
        throw new NotFoundError('Campaign not found.');
      }
      const existing = campSnap.data() as StoredCampaign;
      if (existing.workspaceId !== workspaceId) {
        throw new ForbiddenError('You do not have permission to delete this campaign.');
      }

      const linkedSnap = await tx.get(
        this.linksCol()
          .where('workspaceId', '==', workspaceId)
          .where('campaignId', '==', campaignId),
      );

      tx.delete(campaignRef);

      for (const doc of linkedSnap.docs) {
        const link = doc.data() as StoredLink;
        tx.update(doc.ref, { campaignId: FieldValue.delete() });
        tx.update(this.aliasesCol().doc(link.alias), {
          campaignId: FieldValue.delete(),
        });
      }
    });
  }

  async listBioPagesByWorkspaceId(workspaceId: string): Promise<StoredBioPage[]> {
    const snap = await this.bioPagesCol()
      .where('workspaceId', '==', workspaceId)
      .get();
    return snap.docs
      .map((d) => d.data() as StoredBioPage)
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }

  async getBioPageByWorkspaceId(workspaceId: string): Promise<StoredBioPage | null> {
    const list = await this.listBioPagesByWorkspaceId(workspaceId);
    return list[0] ?? null;
  }

  async getBioPageBySlug(slug: string): Promise<StoredBioPage | null> {
    const slugSnap = await this.bioSlugsCol().doc(slug).get();
    if (!slugSnap.exists) return null;
    const { bioId } = slugSnap.data() as StoredBioSlug;
    const bioSnap = await this.bioPagesCol().doc(bioId).get();
    if (!bioSnap.exists) return null;
    return bioSnap.data() as StoredBioPage;
  }

  async upsertBioPage(input: UpsertBioPageRecordInput): Promise<StoredBioPage> {
    const newSlugRef = this.bioSlugsCol().doc(input.slug);
    const uniqueLinkIds = Array.from(
      new Set(input.items.map((i) => i.linkId).filter((id): id is string => Boolean(id))),
    );

    return this.db.runTransaction(async (tx) => {
      const existingQuery = input.targetBioId
        ? null
        : input.createNew
          ? null
          : await tx.get(
              this.bioPagesCol().where('workspaceId', '==', input.workspaceId).limit(1),
            );
      const targetDocSnap = input.targetBioId
        ? await tx.get(this.bioPagesCol().doc(input.targetBioId))
        : null;
      const slugSnap = await tx.get(newSlugRef);
      const linkSnaps = await Promise.all(
        uniqueLinkIds.map((id) => tx.get(this.linksCol().doc(id))),
      );

      let existing: StoredBioPage | null = null;
      if (targetDocSnap?.exists) {
        const candidate = targetDocSnap.data() as StoredBioPage;
        if (candidate.workspaceId !== input.workspaceId) {
          throw new ForbiddenError('Bio page does not belong to the active workspace.');
        }
        existing = candidate;
      } else if (existingQuery && !existingQuery.empty) {
        existing = existingQuery.docs[0].data() as StoredBioPage;
      }

      if (slugSnap.exists) {
        const slugData = slugSnap.data() as StoredBioSlug;
        if (
          slugData.workspaceId !== input.workspaceId ||
          (existing ? slugData.bioId !== existing.id : true)
        ) {
          throw new ConflictError(`The bio slug "${input.slug}" is already taken.`);
        }
      }

      for (let i = 0; i < linkSnaps.length; i++) {
        const snap = linkSnaps[i];
        if (!snap.exists) {
          throw new NotFoundError(
            `Linked short URL "${uniqueLinkIds[i]}" was not found.`,
          );
        }
        const link = snap.data() as StoredLink;
        if (link.workspaceId !== input.workspaceId) {
          throw new ForbiddenError('Cannot attach a short link from another workspace.');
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
          return stripUndefined({
            id: itemId,
            label: item.label,
            url: item.url,
            linkId: item.linkId,
            order: item.order,
            isActive: item.isActive,
            clickCount: existingClicksById.get(itemId) ?? 0,
          });
        })
        .sort((a, b) => a.order - b.order);

      const bioId = existing ? existing.id : input.bioId;
      const bioRef = this.bioPagesCol().doc(bioId);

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

      if (existing && existing.slug !== input.slug) {
        tx.delete(this.bioSlugsCol().doc(existing.slug));
      }

      const slugDoc: StoredBioSlug = {
        slug: input.slug,
        bioId,
        workspaceId: input.workspaceId,
        createdAt:
          existing && existing.slug === input.slug ? existing.createdAt : input.nowIso,
      };

      tx.set(newSlugRef, slugDoc);
      tx.set(bioRef, stored);

      return stored;
    });
  }

  async deleteBioPage(workspaceId: string, bioId: string): Promise<void> {
    await this.db.runTransaction(async (tx) => {
      const bioRef = this.bioPagesCol().doc(bioId);
      const snap = await tx.get(bioRef);
      if (!snap.exists) {
        throw new NotFoundError('Bio page not found.');
      }
      const existing = snap.data() as StoredBioPage;
      if (existing.workspaceId !== workspaceId) {
        throw new ForbiddenError('Bio page does not belong to the active workspace.');
      }
      tx.delete(bioRef);
      tx.delete(this.bioSlugsCol().doc(existing.slug));
    });
  }

  async incrementBioView(bioId: string): Promise<StoredBioPage | null> {
    const bioRef = this.bioPagesCol().doc(bioId);

    return this.db.runTransaction(async (tx) => {
      const snap = await tx.get(bioRef);
      if (!snap.exists) return null;
      const existing = snap.data() as StoredBioPage;
      const updated: StoredBioPage = {
        ...existing,
        viewCount: (existing.viewCount ?? 0) + 1,
      };
      tx.update(bioRef, {
        viewCount: FieldValue.increment(1),
      });
      return updated;
    });
  }

  async incrementBioItemClick(
    bioId: string,
    itemId: string,
  ): Promise<{ bioPage: StoredBioPage; item: BioLinkItem; linkedCampaignId?: string } | null> {
    const bioRef = this.bioPagesCol().doc(bioId);

    return this.db.runTransaction(async (tx) => {
      const bioSnap = await tx.get(bioRef);
      if (!bioSnap.exists) return null;

      const bio = bioSnap.data() as StoredBioPage;
      const idx = bio.items.findIndex((entry) => entry.id === itemId && entry.isActive);
      if (idx === -1) return null;

      const targetItem = bio.items[idx];
      const linkRef = targetItem.linkId
        ? this.linksCol().doc(targetItem.linkId)
        : null;
      const linkSnap = linkRef ? await tx.get(linkRef) : null;

      let linkedCampaignId: string | undefined;
      let campRef = null;
      let campSnap = null;

      if (linkRef && linkSnap?.exists) {
        const linkData = linkSnap.data() as StoredLink;
        if (linkData.workspaceId === bio.workspaceId) {
          linkedCampaignId = linkData.campaignId;
          if (linkedCampaignId) {
            campRef = this.campaignsCol().doc(linkedCampaignId);
            campSnap = await tx.get(campRef);
          }
        }
      }

      const updatedItem: BioLinkItem = {
        ...targetItem,
        clickCount: (targetItem.clickCount ?? 0) + 1,
      };
      const updatedItems = bio.items.map((entry, i) =>
        i === idx ? updatedItem : entry,
      );
      const updatedBio: StoredBioPage = {
        ...bio,
        items: updatedItems,
      };

      tx.update(bioRef, { items: updatedItems });

      if (linkRef && linkSnap?.exists) {
        const linkData = linkSnap.data() as StoredLink;
        if (linkData.workspaceId === bio.workspaceId) {
          tx.update(linkRef, { clickCount: FieldValue.increment(1) });
        }
      }

      if (campRef && campSnap?.exists) {
        tx.update(campRef, { clickCount: FieldValue.increment(1) });
      }

      return {
        bioPage: updatedBio,
        item: updatedItem,
        linkedCampaignId,
      };
    });
  }

  async recordClickEvent(event: ClickEventRecord): Promise<void> {
    const clean = stripUndefined(event as unknown as Record<string, unknown>);
    await this.clickEventsCol().doc(event.id).create(clean);
  }

  async queryClickEvents(input: QueryClickEventsInput): Promise<ClickEventRecord[]> {
    let query = this.clickEventsCol().where('workspaceId', '==', input.workspaceId);

    if (input.linkId) {
      // Matches index (workspaceId ASC, linkId ASC, timestamp ASC)
      query = query.where('linkId', '==', input.linkId);
    } else if (input.campaignId) {
      // Matches index (workspaceId ASC, campaignId ASC, timestamp ASC)
      query = query.where('campaignId', '==', input.campaignId);
    }

    const snap = await query
      .where('timestamp', '>=', input.startIso)
      .where('timestamp', '<=', input.endIso)
      .orderBy('timestamp', 'asc')
      .get();

    const events = snap.docs.map((doc) => doc.data() as ClickEventRecord);

    if (input.linkId && input.campaignId) {
      return events.filter((e) => e.campaignId === input.campaignId);
    }

    return events;
  }
}
