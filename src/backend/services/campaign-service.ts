import { randomUUID } from 'node:crypto';
import type { CampaignDTO } from '@/shared/types';
import { createCampaignSchema, updateCampaignSchema } from '@/shared/validation';
import { getRepository, type StoredCampaign } from '../repositories';
import { ForbiddenError, NotFoundError, ValidationError } from './errors';
import { cleanUtmParams } from './telemetry';

export function toCampaignDTO(stored: StoredCampaign): CampaignDTO {
  return {
    id: stored.id,
    workspaceId: stored.workspaceId,
    name: stored.name,
    ...(stored.description !== undefined ? { description: stored.description } : {}),
    defaultUtm: stored.defaultUtm,
    linkCount: stored.linkCount,
    clickCount: stored.clickCount,
    createdAt: stored.createdAt,
    updatedAt: stored.updatedAt,
  };
}

export async function listCampaigns(workspaceId: string): Promise<CampaignDTO[]> {
  const repo = getRepository();
  const campaigns = await repo.listCampaigns(workspaceId);
  return campaigns.map(toCampaignDTO);
}

export async function getCampaign(
  workspaceId: string,
  campaignId: string,
): Promise<CampaignDTO> {
  const repo = getRepository();
  const campaign = await repo.getCampaignById(campaignId);
  if (!campaign) {
    throw new NotFoundError('Campaign not found.');
  }
  if (campaign.workspaceId !== workspaceId) {
    throw new ForbiddenError('You do not have access to this campaign.');
  }
  return toCampaignDTO(campaign);
}

export async function createCampaign(
  workspaceId: string,
  input: unknown,
): Promise<CampaignDTO> {
  const parsed = createCampaignSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message ?? 'Invalid campaign input.',
      parsed.error.flatten(),
    );
  }

  const repo = getRepository();
  const nowIso = new Date().toISOString();
  const stored = await repo.createCampaign({
    id: randomUUID(),
    workspaceId,
    name: parsed.data.name,
    description: parsed.data.description,
    defaultUtm: cleanUtmParams(parsed.data.defaultUtm) ?? {},
    nowIso,
  });

  return toCampaignDTO(stored);
}

export async function updateCampaign(
  workspaceId: string,
  campaignId: string,
  input: unknown,
): Promise<CampaignDTO> {
  const parsed = updateCampaignSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message ?? 'Invalid campaign update input.',
      parsed.error.flatten(),
    );
  }

  const repo = getRepository();
  const updated = await repo.updateCampaign(workspaceId, campaignId, {
    ...parsed.data,
    ...(parsed.data.defaultUtm !== undefined
      ? { defaultUtm: cleanUtmParams(parsed.data.defaultUtm) ?? {} }
      : {}),
    nowIso: new Date().toISOString(),
  });

  return toCampaignDTO(updated);
}

export async function deleteCampaign(
  workspaceId: string,
  campaignId: string,
): Promise<void> {
  const repo = getRepository();
  await repo.deleteCampaign(workspaceId, campaignId);
}
