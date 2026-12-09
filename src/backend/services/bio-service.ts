import { randomUUID } from 'node:crypto';
import type {
  BioPageDTO,
  ClickEventRecord,
  PublicBioPageDTO,
} from '@/shared/types';
import {
  normalizeBioSlug,
  upsertBioPageSchema,
} from '@/shared/validation';
import { getRepository, type StoredBioPage } from '../repositories';
import { NotFoundError, ValidationError } from './errors';
import type { HeaderSource } from './security';
import {
  buildClickEventRecord,
  mergeUtmAndBuildDestination,
  type InboundQueryInput,
} from './telemetry';

export function toBioPageDTO(stored: StoredBioPage): BioPageDTO {
  return {
    id: stored.id,
    workspaceId: stored.workspaceId,
    slug: stored.slug,
    title: stored.title,
    bio: stored.bio,
    theme: stored.theme,
    accentColor: stored.accentColor,
    ...(stored.avatarType !== undefined ? { avatarType: stored.avatarType } : {}),
    ...(stored.avatarValue !== undefined ? { avatarValue: stored.avatarValue } : {}),
    items: stored.items,
    viewCount: stored.viewCount,
    createdAt: stored.createdAt,
    updatedAt: stored.updatedAt,
  };
}

export function toPublicBioPageDTO(stored: StoredBioPage): PublicBioPageDTO {
  return {
    id: stored.id,
    slug: stored.slug,
    title: stored.title,
    bio: stored.bio,
    theme: stored.theme,
    accentColor: stored.accentColor,
    ...(stored.avatarType !== undefined ? { avatarType: stored.avatarType } : {}),
    ...(stored.avatarValue !== undefined ? { avatarValue: stored.avatarValue } : {}),
    items: stored.items,
    viewCount: stored.viewCount,
    createdAt: stored.createdAt,
    updatedAt: stored.updatedAt,
  };
}

export async function getWorkspaceBioPage(
  workspaceId: string,
): Promise<BioPageDTO | null> {
  const repo = getRepository();
  const stored = await repo.getBioPageByWorkspaceId(workspaceId);
  return stored ? toBioPageDTO(stored) : null;
}

export async function listWorkspaceBioPages(
  workspaceId: string,
): Promise<BioPageDTO[]> {
  const repo = getRepository();
  const list = await repo.listBioPagesByWorkspaceId(workspaceId);
  return list.map(toBioPageDTO);
}

export async function deleteWorkspaceBioPage(
  workspaceId: string,
  bioId: string,
): Promise<void> {
  const repo = getRepository();
  await repo.deleteBioPage(workspaceId, bioId);
}

export async function upsertWorkspaceBioPage(
  workspaceId: string,
  input: unknown,
): Promise<BioPageDTO> {
  const parsed = upsertBioPageSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message ?? 'Invalid bio page input.',
      parsed.error.flatten(),
    );
  }

  const data = parsed.data;
  const repo = getRepository();
  const nowIso = new Date().toISOString();

  const stored = await repo.upsertBioPage({
    bioId: data.id || randomUUID(),
    ...(data.id ? { targetBioId: data.id } : {}),
    ...(data.createNew ? { createNew: true } : {}),
    workspaceId,
    slug: data.slug,
    title: data.title,
    bio: data.bio,
    theme: data.theme,
    accentColor: data.accentColor,
    avatarType: data.avatarType,
    avatarValue: data.avatarValue,
    items: data.items,
    nowIso,
  });

  return toBioPageDTO(stored);
}

export async function getPublicBioPageBySlug(
  rawSlug: string,
): Promise<PublicBioPageDTO> {
  const slug = normalizeBioSlug(rawSlug);
  if (!slug) {
    throw new NotFoundError('Bio page not found.');
  }

  const repo = getRepository();
  const bio = await repo.getBioPageBySlug(slug);
  if (!bio) {
    throw new NotFoundError('Bio page not found.');
  }

  const incremented = await repo.incrementBioView(bio.id);
  if (!incremented) {
    throw new NotFoundError('Bio page not found.');
  }

  return toPublicBioPageDTO(incremented);
}

export async function visitBioItem(
  rawSlug: string,
  itemId: string,
  context: {
    headers: HeaderSource;
    inboundQuery?: InboundQueryInput;
    now?: Date;
  },
): Promise<{
  destinationUrl: string;
  event: ClickEventRecord;
}> {
  const slug = normalizeBioSlug(rawSlug);
  if (!slug || !itemId.trim()) {
    throw new NotFoundError('Bio link item not found.');
  }

  const repo = getRepository();
  const bio = await repo.getBioPageBySlug(slug);
  if (!bio) {
    throw new NotFoundError('Bio page not found.');
  }

  const result = await repo.incrementBioItemClick(bio.id, itemId.trim());
  if (!result) {
    throw new NotFoundError('Bio link item not found or inactive.');
  }

  const { finalUrl, capturedUtm } = mergeUtmAndBuildDestination(
    result.item.url,
    undefined,
    context.inboundQuery,
  );

  const event = buildClickEventRecord({
    headers: context.headers,
    workspaceId: bio.workspaceId,
    linkId: result.item.linkId,
    campaignId: result.linkedCampaignId,
    bioPageId: bio.id,
    bioItemId: result.item.id,
    utm: capturedUtm,
    now: context.now,
  });

  await repo.recordClickEvent(event);

  return {
    destinationUrl: finalUrl,
    event,
  };
}
