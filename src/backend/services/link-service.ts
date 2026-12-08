import { randomBytes, randomUUID } from 'node:crypto';
import {
  AUTO_ALIAS_ALPHABET,
  AUTO_ALIAS_LENGTH,
  DEFAULT_QR_CONFIG,
  RESERVED_ALIAS_SET,
} from '@/shared/constants';
import type {
  BulkCreateLinksResponse,
  BulkLinkResultItem,
  ClickEventRecord,
  LinkDTO,
  QrConfig,
  UtmParams,
} from '@/shared/types';
import {
  bulkCreateLinksSchema,
  createLinkSchema,
  normalizeAlias,
  qrConfigSchema,
  unlockLinkSchema,
  updateLinkSchema,
} from '@/shared/validation';
import {
  getRepository,
  type ListLinksFilter,
  type StoredLink,
  type UpdateLinkRecordPatch,
} from '../repositories';
import {
  ConflictError,
  ForbiddenError,
  GoneError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from './errors';
import {
  enforceRateLimit,
  extractClientIp,
  hashPassword,
  hashVisitorIp,
  RATE_LIMIT_POLICIES,
  verifyPassword,
  type HeaderSource,
} from './security';
import {
  buildClickEventRecord,
  cleanUtmParams,
  mergeUtmAndBuildDestination,
  mergeUtmRecords,
  utmParamsToSearchParams,
  type InboundQueryInput,
} from './telemetry';

export function toLinkDTO(stored: StoredLink): LinkDTO {
  return {
    id: stored.id,
    workspaceId: stored.workspaceId,
    alias: stored.alias,
    shortPath: `/r/${stored.alias}`,
    destinationUrl: stored.destinationUrl,
    ...(stored.title !== undefined ? { title: stored.title } : {}),
    ...(stored.campaignId !== undefined ? { campaignId: stored.campaignId } : {}),
    ...(stored.utmDefaults !== undefined ? { utmDefaults: stored.utmDefaults } : {}),
    ...(stored.expiresAt !== undefined ? { expiresAt: stored.expiresAt } : {}),
    hasPassword: Boolean(stored.passwordHash),
    qrEnabled: stored.qrEnabled,
    ...(stored.qrConfig !== undefined ? { qrConfig: stored.qrConfig } : {}),
    isActive: stored.isActive,
    clickCount: stored.clickCount,
    createdAt: stored.createdAt,
    updatedAt: stored.updatedAt,
  };
}

export function generateCandidateAlias(): string {
  const alphabetLen = AUTO_ALIAS_ALPHABET.length; // 36
  const maxValidByte = 256 - (256 % alphabetLen); // 252, zero modulo bias
  let result = '';

  while (result.length < AUTO_ALIAS_LENGTH) {
    const bytes = randomBytes(AUTO_ALIAS_LENGTH * 2);
    for (let i = 0; i < bytes.length && result.length < AUTO_ALIAS_LENGTH; i++) {
      const b = bytes[i];
      if (b < maxValidByte) {
        result += AUTO_ALIAS_ALPHABET[b % alphabetLen];
      }
    }
  }

  return result;
}

async function generateUniqueAlias(): Promise<string> {
  const repo = getRepository();
  for (let attempt = 0; attempt < 15; attempt++) {
    const candidate = generateCandidateAlias();
    if (RESERVED_ALIAS_SET.has(candidate)) continue;
    const exists = await repo.aliasExists(candidate);
    if (!exists) return candidate;
  }
  throw new ConflictError('Failed to allocate a unique short alias. Please retry.');
}

function resolveQrConfig(
  qrEnabled: boolean,
  partial?: Partial<QrConfig>,
): QrConfig | undefined {
  if (!qrEnabled && !partial) return undefined;
  return qrConfigSchema.parse({
    ...DEFAULT_QR_CONFIG,
    ...partial,
  });
}

export async function createLink(
  workspaceId: string,
  input: unknown,
): Promise<LinkDTO> {
  const parsed = createLinkSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message ?? 'Invalid link input.',
      parsed.error.flatten(),
    );
  }

  const data = parsed.data;
  const repo = getRepository();
  const isCustom = Boolean(data.customAlias);
  const qrEnabled = Boolean(data.qrEnabled);
  const qrConfig = resolveQrConfig(qrEnabled, data.qrConfig);
  const passwordHash = data.password ? hashPassword(data.password) : undefined;
  const cleanedUtmDefaults = cleanUtmParams(data.utmDefaults);

  const maxAttempts = isCustom ? 1 : 4;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const alias = data.customAlias
      ? normalizeAlias(data.customAlias)
      : await generateUniqueAlias();
    const nowIso = new Date().toISOString();

    try {
      const stored = await repo.createLink({
        id: randomUUID(),
        workspaceId,
        alias,
        destinationUrl: data.destinationUrl,
        title: data.title,
        campaignId: data.campaignId,
        utmDefaults: cleanedUtmDefaults,
        expiresAt: data.expiresAt ?? null,
        passwordHash,
        qrEnabled,
        qrConfig,
        isActive: true,
        nowIso,
      });
      return toLinkDTO(stored);
    } catch (err) {
      if (!isCustom && err instanceof ConflictError && attempt < maxAttempts - 1) {
        continue;
      }
      throw err;
    }
  }

  throw new ConflictError('Unable to create short link due to alias collision.');
}

export async function listLinks(
  workspaceId: string,
  filter?: ListLinksFilter,
): Promise<LinkDTO[]> {
  const repo = getRepository();
  const links = await repo.listLinks(workspaceId, filter);
  return links.map(toLinkDTO);
}

export async function getLink(workspaceId: string, linkId: string): Promise<LinkDTO> {
  const repo = getRepository();
  const link = await repo.getLinkById(linkId);
  if (!link) {
    throw new NotFoundError('Link not found.');
  }
  if (link.workspaceId !== workspaceId) {
    throw new ForbiddenError('You do not have access to this link.');
  }
  return toLinkDTO(link);
}

export async function updateLink(
  workspaceId: string,
  linkId: string,
  input: unknown,
): Promise<LinkDTO> {
  const parsed = updateLinkSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message ?? 'Invalid link update input.',
      parsed.error.flatten(),
    );
  }

  const data = parsed.data;
  const repo = getRepository();
  const existing = await repo.getLinkById(linkId);
  if (!existing) {
    throw new NotFoundError('Link not found.');
  }
  if (existing.workspaceId !== workspaceId) {
    throw new ForbiddenError('You do not have permission to update this link.');
  }

  const patch: UpdateLinkRecordPatch = {
    nowIso: new Date().toISOString(),
  };

  if (data.destinationUrl !== undefined) patch.destinationUrl = data.destinationUrl;
  if (data.customAlias !== undefined) patch.alias = normalizeAlias(data.customAlias);
  if (data.title !== undefined) patch.title = data.title;
  if (data.campaignId !== undefined) patch.campaignId = data.campaignId;
  if (data.utmDefaults !== undefined) {
    patch.utmDefaults =
      data.utmDefaults === null ? null : (cleanUtmParams(data.utmDefaults) ?? null);
  }
  if (data.expiresAt !== undefined) patch.expiresAt = data.expiresAt;
  if (data.isActive !== undefined) patch.isActive = data.isActive;
  if (data.qrEnabled !== undefined) patch.qrEnabled = data.qrEnabled;

  if (data.password !== undefined) {
    patch.passwordHash = data.password === null ? null : hashPassword(data.password);
  }

  if (data.qrConfig !== undefined) {
    if (data.qrConfig === null) {
      patch.qrConfig = null;
    } else {
      patch.qrConfig = qrConfigSchema.parse({
        ...DEFAULT_QR_CONFIG,
        ...existing.qrConfig,
        ...data.qrConfig,
      });
    }
  } else if (data.qrEnabled === true && !existing.qrConfig) {
    patch.qrConfig = { ...DEFAULT_QR_CONFIG };
  }

  const updated = await repo.updateLink(workspaceId, linkId, patch);
  return toLinkDTO(updated);
}

export async function deleteLink(workspaceId: string, linkId: string): Promise<void> {
  const repo = getRepository();
  await repo.deleteLink(workspaceId, linkId);
}

export async function bulkCreateLinks(
  workspaceId: string,
  input: unknown,
): Promise<BulkCreateLinksResponse> {
  const parsed = bulkCreateLinksSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message ?? 'Invalid bulk link request.',
      parsed.error.flatten(),
    );
  }

  const { items, sharedCampaignId, sharedUtmDefaults, sharedExpiresAt } = parsed.data;
  const repo = getRepository();

  if (sharedCampaignId) {
    const campaign = await repo.getCampaignById(sharedCampaignId);
    if (!campaign) {
      throw new NotFoundError('Campaign not found.');
    }
    if (campaign.workspaceId !== workspaceId) {
      throw new ForbiddenError('Campaign does not belong to this workspace.');
    }
  }

  const results: BulkLinkResultItem[] = [];
  let createdCount = 0;
  let failedCount = 0;

  // Process sequentially so duplicate custom aliases in the same batch fail deterministically
  for (let index = 0; index < items.length; index++) {
    const item = items[index];
    try {
      const mergedUtm = mergeUtmRecords(sharedUtmDefaults, item.utmDefaults);

      const link = await createLink(workspaceId, {
        destinationUrl: item.destinationUrl,
        customAlias: item.customAlias,
        title: item.title,
        campaignId: sharedCampaignId,
        utmDefaults: mergedUtm,
        expiresAt: item.expiresAt ?? sharedExpiresAt,
      });

      createdCount += 1;
      results.push({
        index,
        inputUrl: item.destinationUrl,
        status: 'created',
        link,
      });
    } catch (err) {
      failedCount += 1;
      results.push({
        index,
        inputUrl: item.destinationUrl,
        status: 'error',
        error: err instanceof Error ? err.message : 'Failed to create short link.',
      });
    }
  }

  return {
    results,
    createdCount,
    failedCount,
  };
}

export type ResolveAliasResult =
  | { status: 'not_found'; alias: string }
  | { status: 'gone'; alias: string; reason: 'inactive' | 'expired' }
  | { status: 'unlock_required'; alias: string }
  | {
      status: 'redirect';
      alias: string;
      linkId: string;
      destinationUrl: string;
      event: ClickEventRecord;
    };

async function resolveCombinedDefaultUtm(
  campaignId: string | undefined,
  linkUtm: UtmParams | undefined,
): Promise<UtmParams | undefined> {
  if (!campaignId) return cleanUtmParams(linkUtm);
  const repo = getRepository();
  const campaign = await repo.getCampaignById(campaignId);
  if (!campaign) return cleanUtmParams(linkUtm);
  return mergeUtmRecords(campaign.defaultUtm, linkUtm);
}

export async function resolveAlias(
  rawAlias: string,
  context: {
    headers: HeaderSource;
    inboundQuery?: InboundQueryInput;
    now?: Date;
  },
): Promise<ResolveAliasResult> {
  const alias = normalizeAlias(rawAlias);
  if (!alias) {
    return { status: 'not_found', alias };
  }

  const repo = getRepository();
  const aliasRecord = await repo.getAliasRecord(alias);

  // 1. Missing -> 404
  if (!aliasRecord) {
    return { status: 'not_found', alias };
  }

  // 2. Inactive or expired -> 410
  if (!aliasRecord.isActive) {
    return { status: 'gone', alias, reason: 'inactive' };
  }

  const now = context.now ?? new Date();
  if (aliasRecord.expiresAt) {
    const expMs = Date.parse(aliasRecord.expiresAt);
    if (!Number.isNaN(expMs) && expMs <= now.getTime()) {
      return { status: 'gone', alias, reason: 'expired' };
    }
  }

  // 3. Password-protected -> unlock required (NEVER expose destinationUrl)
  if (aliasRecord.passwordHash) {
    return { status: 'unlock_required', alias };
  }

  // 4. Active -> merge UTMs, record ClickEventRecord, increment counters, return destination
  const combinedDefaultUtm = await resolveCombinedDefaultUtm(
    aliasRecord.campaignId,
    aliasRecord.utmDefaults,
  );
  const { finalUrl, capturedUtm } = mergeUtmAndBuildDestination(
    aliasRecord.destinationUrl,
    combinedDefaultUtm,
    context.inboundQuery,
  );

  const event = buildClickEventRecord({
    headers: context.headers,
    workspaceId: aliasRecord.workspaceId,
    linkId: aliasRecord.linkId,
    alias: aliasRecord.alias,
    campaignId: aliasRecord.campaignId,
    utm: capturedUtm,
    now,
  });

  await repo.recordClickEvent(event);
  await repo.incrementLinkClick(aliasRecord.linkId, aliasRecord.campaignId);

  return {
    status: 'redirect',
    alias: aliasRecord.alias,
    linkId: aliasRecord.linkId,
    destinationUrl: finalUrl,
    event,
  };
}

export async function unlockAlias(
  input: unknown,
  headers: HeaderSource,
  now: Date = new Date(),
): Promise<{ destinationUrl: string; event: ClickEventRecord }> {
  const parsed = unlockLinkSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message ?? 'Invalid unlock payload.',
      parsed.error.flatten(),
    );
  }

  const { alias, password, utm } = parsed.data;
  const repo = getRepository();
  const aliasRecord = await repo.getAliasRecord(alias);

  if (!aliasRecord) {
    throw new NotFoundError('Short link not found.');
  }

  if (!aliasRecord.isActive) {
    throw new GoneError('This short link has been disabled.');
  }

  if (aliasRecord.expiresAt) {
    const expMs = Date.parse(aliasRecord.expiresAt);
    if (!Number.isNaN(expMs) && expMs <= now.getTime()) {
      throw new GoneError('This short link has expired.');
    }
  }

  const ipHash = hashVisitorIp(extractClientIp(headers));
  enforceRateLimit({
    key: `unlock:${alias}:${ipHash}`,
    ...RATE_LIMIT_POLICIES.UNLOCK_LINK,
    message: 'Too many unlock attempts. Please wait a minute and try again.',
    nowMs: now.getTime(),
  });

  if (aliasRecord.passwordHash) {
    const valid = verifyPassword(password, aliasRecord.passwordHash);
    if (!valid) {
      throw new UnauthorizedError('Incorrect password for this link.');
    }
  }

  const combinedDefaultUtm = await resolveCombinedDefaultUtm(
    aliasRecord.campaignId,
    aliasRecord.utmDefaults,
  );

  const { finalUrl, capturedUtm } = mergeUtmAndBuildDestination(
    aliasRecord.destinationUrl,
    combinedDefaultUtm,
    utmParamsToSearchParams(utm),
  );

  const event = buildClickEventRecord({
    headers,
    workspaceId: aliasRecord.workspaceId,
    linkId: aliasRecord.linkId,
    alias: aliasRecord.alias,
    campaignId: aliasRecord.campaignId,
    utm: capturedUtm,
    now,
  });

  await repo.recordClickEvent(event);
  await repo.incrementLinkClick(aliasRecord.linkId, aliasRecord.campaignId);

  return {
    destinationUrl: finalUrl,
    event,
  };
}
