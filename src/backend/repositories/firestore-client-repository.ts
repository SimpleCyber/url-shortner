import { randomUUID } from 'node:crypto';
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  increment,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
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

function stripUndefined<T>(obj: T): T {
  if (Array.isArray(obj)) {
    return obj.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (
    obj !== null &&
    typeof obj === 'object' &&
    Object.getPrototypeOf(obj) === Object.prototype
  ) {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
      if (value === undefined) continue;
      result[key] = stripUndefined(value);
    }
    return result as T;
  }
  return obj;
}

function getServerFirebaseWebApp(): FirebaseApp {
  const existing = getApps().find((a) => a.name === 'server-firestore-client');
  if (existing) return existing;
  return initializeApp(
    {
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId:
        process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    },
    'server-firestore-client',
  );
}

export class FirestoreClientRepository implements StorageRepository {
  readonly driver = 'firestore' as const;
  private cachedDb?: Firestore;

  private get db(): Firestore {
    if (!this.cachedDb) {
      const app = getApps().some((a) => a.name === 'server-firestore-client')
        ? getApp('server-firestore-client')
        : getServerFirebaseWebApp();
      this.cachedDb = getFirestore(app);
    }
    return this.cachedDb;
  }

  async createWorkspace(input: {
    id: string;
    name: string;
    normalizedName: string;
    nowIso: string;
  }): Promise<StoredWorkspace> {
    const workspaceRef = doc(this.db, 'workspaces', input.id);
    const nameRef = doc(this.db, 'workspaceNames', input.normalizedName);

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

    await runTransaction(this.db, async (tx) => {
      const existingName = await tx.get(nameRef);
      if (existingName.exists()) {
        throw new ConflictError('A workspace with this name already exists.');
      }
      tx.set(nameRef, nameRecord);
      tx.set(workspaceRef, workspace);
    });

    return workspace;
  }

  async getWorkspaceById(workspaceId: string): Promise<StoredWorkspace | null> {
    const snap = await getDoc(doc(this.db, 'workspaces', workspaceId));
    return snap.exists() ? (snap.data() as StoredWorkspace) : null;
  }

  async getWorkspaceByNormalizedName(normalizedName: string): Promise<StoredWorkspace | null> {
    const nameSnap = await getDoc(doc(this.db, 'workspaceNames', normalizedName));
    if (!nameSnap.exists()) return null;
    const { workspaceId } = nameSnap.data() as StoredWorkspaceName;
    return this.getWorkspaceById(workspaceId);
  }

  async aliasExists(alias: string): Promise<boolean> {
    const snap = await getDoc(doc(this.db, 'aliases', alias));
    return snap.exists();
  }

  async createLink(input: CreateLinkRecordInput): Promise<StoredLink> {
    const linkRef = doc(this.db, 'links', input.id);
    const aliasRef = doc(this.db, 'aliases', input.alias);
    const campaignRef = input.campaignId ? doc(this.db, 'campaigns', input.campaignId) : null;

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

    await runTransaction(this.db, async (tx) => {
      const existingAlias = await tx.get(aliasRef);
      if (existingAlias.exists()) {
        throw new ConflictError(`Alias "${input.alias}" is already in use.`);
      }
      if (campaignRef) {
        const campaignSnap = await tx.get(campaignRef);
        if (!campaignSnap.exists()) {
          throw new NotFoundError('Referenced campaign does not exist.');
        }
        const campaignData = campaignSnap.data() as StoredCampaign;
        if (campaignData.workspaceId !== input.workspaceId) {
          throw new ForbiddenError('Campaign does not belong to the active workspace.');
        }
        tx.update(campaignRef, {
          linkCount: campaignData.linkCount + 1,
          updatedAt: input.nowIso,
        });
      }
      tx.set(aliasRef, aliasRecord);
      tx.set(linkRef, link);
    });

    return link;
  }

  async getLinkById(linkId: string): Promise<StoredLink | null> {
    const snap = await getDoc(doc(this.db, 'links', linkId));
    return snap.exists() ? (snap.data() as StoredLink) : null;
  }

  async getAliasRecord(alias: string): Promise<StoredAlias | null> {
    const snap = await getDoc(doc(this.db, 'aliases', alias));
    return snap.exists() ? (snap.data() as StoredAlias) : null;
  }

  async listLinks(workspaceId: string, filter?: ListLinksFilter): Promise<StoredLink[]> {
    const q = query(collection(this.db, 'links'), where('workspaceId', '==', workspaceId));
    const snap = await getDocs(q);
    let results = snap.docs
      .map((d) => d.data() as StoredLink)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    if (filter?.campaignId) {
      results = results.filter((item) => item.campaignId === filter.campaignId);
    }
    if (filter?.q) {
      const term = filter.q.trim().toLowerCase();
      if (term) {
        results = results.filter(
          (item) =>
            item.alias.toLowerCase().includes(term) ||
            item.destinationUrl.toLowerCase().includes(term) ||
            (item.title ?? '').toLowerCase().includes(term),
        );
      }
    }
    return results;
  }

  async updateLink(
    workspaceId: string,
    linkId: string,
    patch: UpdateLinkRecordPatch,
  ): Promise<StoredLink> {
    const linkRef = doc(this.db, 'links', linkId);
    let updatedLink!: StoredLink;

    await runTransaction(this.db, async (tx) => {
      const existingSnap = await tx.get(linkRef);
      if (!existingSnap.exists()) {
        throw new NotFoundError('Link not found.');
      }
      const existing = existingSnap.data() as StoredLink;
      if (existing.workspaceId !== workspaceId) {
        throw new ForbiddenError('Link does not belong to the active workspace.');
      }

      if (patch.campaignId) {
        const campaignSnap = await tx.get(doc(this.db, 'campaigns', patch.campaignId));
        if (!campaignSnap.exists()) {
          throw new NotFoundError('Campaign not found.');
        }
        const campaignData = campaignSnap.data() as StoredCampaign;
        if (campaignData.workspaceId !== workspaceId) {
          throw new ForbiddenError('Campaign does not belong to the active workspace.');
        }
      }

      const nextAlias = patch.alias ?? existing.alias;
      const aliasChanged = nextAlias !== existing.alias;
      if (aliasChanged) {
        const newAliasSnap = await tx.get(doc(this.db, 'aliases', nextAlias));
        if (newAliasSnap.exists()) {
          throw new ConflictError(`Alias "${nextAlias}" is already in use.`);
        }
      }

      const next: StoredLink = {
        ...existing,
        alias: nextAlias,
        destinationUrl: patch.destinationUrl ?? existing.destinationUrl,
        qrEnabled: patch.qrEnabled ?? existing.qrEnabled,
        isActive: patch.isActive ?? existing.isActive,
        updatedAt: patch.nowIso,
      };

      if (patch.title === null) delete next.title;
      else if (patch.title !== undefined) next.title = patch.title;

      if (patch.campaignId === null) delete next.campaignId;
      else if (patch.campaignId !== undefined) next.campaignId = patch.campaignId;

      if (patch.utmDefaults === null) delete next.utmDefaults;
      else if (patch.utmDefaults !== undefined) next.utmDefaults = patch.utmDefaults;

      if (patch.expiresAt === null) next.expiresAt = null;
      else if (patch.expiresAt !== undefined) next.expiresAt = patch.expiresAt;

      if (patch.passwordHash === null) delete next.passwordHash;
      else if (patch.passwordHash !== undefined) next.passwordHash = patch.passwordHash;

      if (patch.qrConfig === null) delete next.qrConfig;
      else if (patch.qrConfig !== undefined) next.qrConfig = patch.qrConfig;

      updatedLink = stripUndefined(next);

      const nextAliasRecord: StoredAlias = stripUndefined({
        alias: nextAlias,
        linkId: existing.id,
        workspaceId,
        destinationUrl: updatedLink.destinationUrl,
        expiresAt: updatedLink.expiresAt,
        passwordHash: updatedLink.passwordHash,
        isActive: updatedLink.isActive,
        campaignId: updatedLink.campaignId,
        utmDefaults: updatedLink.utmDefaults,
      });

      if (aliasChanged) {
        tx.delete(doc(this.db, 'aliases', existing.alias));
      }
      tx.set(doc(this.db, 'aliases', nextAlias), nextAliasRecord);
      tx.set(linkRef, updatedLink);
    });

    return updatedLink;
  }

  async deleteLink(workspaceId: string, linkId: string): Promise<void> {
    const linkRef = doc(this.db, 'links', linkId);
    await runTransaction(this.db, async (tx) => {
      const snap = await tx.get(linkRef);
      if (!snap.exists()) {
        throw new NotFoundError('Link not found.');
      }
      const existing = snap.data() as StoredLink;
      if (existing.workspaceId !== workspaceId) {
        throw new ForbiddenError('Link does not belong to the active workspace.');
      }
      tx.delete(linkRef);
      tx.delete(doc(this.db, 'aliases', existing.alias));
    });
  }

  async incrementLinkClick(linkId: string, campaignId?: string): Promise<void> {
    const batch = writeBatch(this.db);
    batch.update(doc(this.db, 'links', linkId), { clickCount: increment(1) });
    if (campaignId) {
      batch.update(doc(this.db, 'campaigns', campaignId), { clickCount: increment(1) });
    }
    await batch.commit();
  }

  async createCampaign(input: CreateCampaignRecordInput): Promise<StoredCampaign> {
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
    await setDoc(doc(this.db, 'campaigns', input.id), campaign);
    return campaign;
  }

  async getCampaignById(campaignId: string): Promise<StoredCampaign | null> {
    const snap = await getDoc(doc(this.db, 'campaigns', campaignId));
    return snap.exists() ? (snap.data() as StoredCampaign) : null;
  }

  async listCampaigns(workspaceId: string): Promise<StoredCampaign[]> {
    const q = query(collection(this.db, 'campaigns'), where('workspaceId', '==', workspaceId));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as StoredCampaign)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async updateCampaign(
    workspaceId: string,
    campaignId: string,
    patch: UpdateCampaignRecordPatch,
  ): Promise<StoredCampaign> {
    const ref = doc(this.db, 'campaigns', campaignId);
    let updated!: StoredCampaign;

    await runTransaction(this.db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        throw new NotFoundError('Campaign not found.');
      }
      const existing = snap.data() as StoredCampaign;
      if (existing.workspaceId !== workspaceId) {
        throw new ForbiddenError('Campaign does not belong to the active workspace.');
      }
      const next: StoredCampaign = {
        ...existing,
        name: patch.name ?? existing.name,
        defaultUtm: patch.defaultUtm ?? existing.defaultUtm,
        updatedAt: patch.nowIso,
      };
      if (patch.description === null) delete next.description;
      else if (patch.description !== undefined) next.description = patch.description;
      updated = stripUndefined(next);
      tx.set(ref, updated);
    });

    return updated;
  }

  async deleteCampaign(workspaceId: string, campaignId: string): Promise<void> {
    const ref = doc(this.db, 'campaigns', campaignId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new NotFoundError('Campaign not found.');
    }
    const existing = snap.data() as StoredCampaign;
    if (existing.workspaceId !== workspaceId) {
      throw new ForbiddenError('Campaign does not belong to the active workspace.');
    }

    const linksSnap = await getDocs(
      query(collection(this.db, 'links'), where('workspaceId', '==', workspaceId)),
    );
    const nowIso = new Date().toISOString();
    const batch = writeBatch(this.db);
    batch.delete(ref);
    for (const linkDoc of linksSnap.docs) {
      const data = linkDoc.data() as StoredLink;
      if (data.campaignId !== campaignId) continue;
      delete data.campaignId;
      batch.set(linkDoc.ref, stripUndefined({ ...data, updatedAt: nowIso }));
    }
    await batch.commit();
  }

  async listBioPagesByWorkspaceId(workspaceId: string): Promise<StoredBioPage[]> {
    const q = query(collection(this.db, 'bioPages'), where('workspaceId', '==', workspaceId));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as StoredBioPage)
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }

  async getBioPageByWorkspaceId(workspaceId: string): Promise<StoredBioPage | null> {
    const list = await this.listBioPagesByWorkspaceId(workspaceId);
    return list[0] ?? null;
  }

  async getBioPageBySlug(slug: string): Promise<StoredBioPage | null> {
    const slugSnap = await getDoc(doc(this.db, 'bioSlugs', slug));
    if (!slugSnap.exists()) return null;
    const { bioId } = slugSnap.data() as StoredBioSlug;
    const bioSnap = await getDoc(doc(this.db, 'bioPages', bioId));
    return bioSnap.exists() ? (bioSnap.data() as StoredBioPage) : null;
  }

  async upsertBioPage(input: UpsertBioPageRecordInput): Promise<StoredBioPage> {
    const existingByWorkspace =
      !input.targetBioId && !input.createNew
        ? await this.getBioPageByWorkspaceId(input.workspaceId)
        : null;
    const bioId = input.targetBioId ?? existingByWorkspace?.id ?? input.bioId;
    let saved!: StoredBioPage;

    await runTransaction(this.db, async (tx) => {
      const slugRef = doc(this.db, 'bioSlugs', input.slug);
      const slugSnap = await tx.get(slugRef);
      const bioRef = doc(this.db, 'bioPages', bioId);
      const existingSnap = await tx.get(bioRef);
      const existingBio = existingSnap.exists()
        ? (existingSnap.data() as StoredBioPage)
        : existingByWorkspace;

      if (existingBio && existingBio.workspaceId !== input.workspaceId) {
        throw new ForbiddenError('Bio page does not belong to the active workspace.');
      }

      if (slugSnap.exists()) {
        const slugOwner = slugSnap.data() as StoredBioSlug;
        if (!existingBio || slugOwner.bioId !== existingBio.id) {
          throw new ConflictError(`Bio slug "${input.slug}" is already claimed.`);
        }
      }

      if (existingBio && existingBio.slug !== input.slug) {
        tx.delete(doc(this.db, 'bioSlugs', existingBio.slug));
      }

      const existingClicks = new Map<string, number>();
      for (const item of existingBio?.items ?? []) {
        existingClicks.set(item.id, item.clickCount);
      }

      const nextItems: BioLinkItem[] = input.items.map((item) => {
        const id = item.id || randomUUID();
        return stripUndefined({
          id,
          label: item.label,
          url: item.url,
          linkId: item.linkId,
          order: item.order,
          isActive: item.isActive,
          clickCount: existingClicks.get(id) ?? 0,
        });
      });

      saved = stripUndefined({
        id: bioId,
        workspaceId: input.workspaceId,
        slug: input.slug,
        title: input.title,
        bio: input.bio,
        theme: input.theme,
        accentColor: input.accentColor,
        avatarType: input.avatarType,
        avatarValue: input.avatarValue,
        items: nextItems,
        viewCount: existingBio?.viewCount ?? 0,
        createdAt: existingBio?.createdAt ?? input.nowIso,
        updatedAt: input.nowIso,
      });

      tx.set(slugRef, {
        slug: input.slug,
        bioId,
        workspaceId: input.workspaceId,
        createdAt: input.nowIso,
      });
      tx.set(bioRef, saved);
    });
    return saved;
  }

  async deleteBioPage(workspaceId: string, bioId: string): Promise<void> {
    const bioRef = doc(this.db, 'bioPages', bioId);
    await runTransaction(this.db, async (tx) => {
      const snap = await tx.get(bioRef);
      if (!snap.exists()) {
        throw new NotFoundError('Bio page not found.');
      }
      const existing = snap.data() as StoredBioPage;
      if (existing.workspaceId !== workspaceId) {
        throw new ForbiddenError('Bio page does not belong to the active workspace.');
      }
      tx.delete(bioRef);
      tx.delete(doc(this.db, 'bioSlugs', existing.slug));
    });
  }

  async incrementBioView(bioId: string): Promise<StoredBioPage | null> {
    const ref = doc(this.db, 'bioPages', bioId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    await updateDoc(ref, { viewCount: increment(1) });
    const data = snap.data() as StoredBioPage;
    return { ...data, viewCount: data.viewCount + 1 };
  }

  async incrementBioItemClick(
    bioId: string,
    itemId: string,
  ): Promise<{ bioPage: StoredBioPage; item: BioLinkItem; linkedCampaignId?: string } | null> {
    const bioRef = doc(this.db, 'bioPages', bioId);
    let result: { bioPage: StoredBioPage; item: BioLinkItem; linkedCampaignId?: string } | null =
      null;

    await runTransaction(this.db, async (tx) => {
      const bioSnap = await tx.get(bioRef);
      if (!bioSnap.exists()) return;
      const existing = bioSnap.data() as StoredBioPage;
      let matched: BioLinkItem | undefined;
      const nextItems: BioLinkItem[] = existing.items.map((entry) => {
        if (entry.id !== itemId) return entry;
        matched = { ...entry, clickCount: entry.clickCount + 1 };
        return matched;
      });
      if (!matched) return;
      const updated: StoredBioPage = { ...existing, items: nextItems };
      tx.set(bioRef, stripUndefined(updated));
      result = { bioPage: updated, item: matched };
    });

    return result;
  }

  async recordClickEvent(event: ClickEventRecord): Promise<void> {
    const id = event.id || randomUUID();
    await setDoc(doc(this.db, 'clickEvents', id), stripUndefined({ ...event, id }));
  }

  async queryClickEvents(input: QueryClickEventsInput): Promise<ClickEventRecord[]> {
    const q = query(
      collection(this.db, 'clickEvents'),
      where('workspaceId', '==', input.workspaceId),
    );
    const snap = await getDocs(q);
    let events = snap.docs
      .map((d) => d.data() as ClickEventRecord)
      .filter((e) => e.timestamp >= input.startIso && e.timestamp <= input.endIso)
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    if (input.linkId) events = events.filter((e) => e.linkId === input.linkId);
    if (input.campaignId) events = events.filter((e) => e.campaignId === input.campaignId);
    return events;
  }
}
