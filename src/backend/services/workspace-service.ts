import { randomUUID } from 'node:crypto';
import { LOST_WORKSPACE_WARNING } from '@/shared/constants';
import type { WorkspaceDTO } from '@/shared/types';
import {
  normalizeWorkspaceName,
  workspaceNameInputSchema,
} from '@/shared/validation';
import { getRepository, type StoredWorkspace } from '../repositories';
import { NotFoundError, UnauthorizedError, ValidationError } from './errors';
import {
  enforceRateLimit,
  extractClientIp,
  hashVisitorIp,
  parseSessionCookieFromHeaders,
  RATE_LIMIT_POLICIES,
  signWorkspaceSession,
  verifyWorkspaceSession,
  type HeaderSource,
} from './security';

export function toWorkspaceDTO(stored: StoredWorkspace): WorkspaceDTO {
  return {
    id: stored.id,
    name: stored.name,
    normalizedName: stored.normalizedName,
    createdAt: stored.createdAt,
    updatedAt: stored.updatedAt,
  };
}

function extractCookieToken(
  cookieOrHeaders: string | null | undefined | HeaderSource,
): string | null {
  if (cookieOrHeaders === null || cookieOrHeaders === undefined) {
    return null;
  }
  if (typeof cookieOrHeaders === 'string') {
    return cookieOrHeaders;
  }
  return parseSessionCookieFromHeaders(cookieOrHeaders);
}

export async function createWorkspace(
  input: unknown,
  headers?: HeaderSource,
): Promise<{ workspace: WorkspaceDTO; sessionToken: string; warning: string }> {
  if (headers) {
    const ipHash = hashVisitorIp(extractClientIp(headers));
    enforceRateLimit({
      key: `ws:create:${ipHash}`,
      ...RATE_LIMIT_POLICIES.CREATE_WORKSPACE,
      message: 'Too many workspace creation attempts. Please wait a minute.',
    });
  }

  const parsed = workspaceNameInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message ?? 'Invalid workspace name.',
      parsed.error.flatten(),
    );
  }

  const normalizedName = normalizeWorkspaceName(parsed.data.name);
  const nowIso = new Date().toISOString();
  const repo = getRepository();

  const stored = await repo.createWorkspace({
    id: randomUUID(),
    name: parsed.data.name,
    normalizedName,
    nowIso,
  });

  const sessionToken = signWorkspaceSession({
    workspaceId: stored.id,
    normalizedName: stored.normalizedName,
  });

  return {
    workspace: toWorkspaceDTO(stored),
    sessionToken,
    warning: LOST_WORKSPACE_WARNING,
  };
}

export async function enterWorkspace(
  input: unknown,
  headers?: HeaderSource,
): Promise<{ workspace: WorkspaceDTO; sessionToken: string; warning: string }> {
  if (headers) {
    const ipHash = hashVisitorIp(extractClientIp(headers));
    enforceRateLimit({
      key: `ws:enter:${ipHash}`,
      ...RATE_LIMIT_POLICIES.ENTER_WORKSPACE,
      message: 'Too many workspace entry attempts. Please wait a minute.',
    });
  }

  const parsed = workspaceNameInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message ?? 'Invalid workspace name.',
      parsed.error.flatten(),
    );
  }

  const normalizedName = normalizeWorkspaceName(parsed.data.name);
  const repo = getRepository();
  const stored = await repo.getWorkspaceByNormalizedName(normalizedName);
  if (!stored) {
    throw new NotFoundError(
      'Workspace not found. Check the unique workspace name and try again.',
    );
  }

  const sessionToken = signWorkspaceSession({
    workspaceId: stored.id,
    normalizedName: stored.normalizedName,
  });

  return {
    workspace: toWorkspaceDTO(stored),
    sessionToken,
    warning: LOST_WORKSPACE_WARNING,
  };
}

export async function getCurrentWorkspace(
  cookieOrHeaders: string | null | undefined | HeaderSource,
): Promise<{ workspace: WorkspaceDTO | null; isStale: boolean; warning: string }> {
  const token = extractCookieToken(cookieOrHeaders);
  if (!token) {
    return { workspace: null, isStale: false, warning: LOST_WORKSPACE_WARNING };
  }

  const session = verifyWorkspaceSession(token);
  if (!session) {
    return { workspace: null, isStale: true, warning: LOST_WORKSPACE_WARNING };
  }

  const repo = getRepository();
  const stored = await repo.getWorkspaceById(session.workspaceId);
  if (!stored) {
    return { workspace: null, isStale: true, warning: LOST_WORKSPACE_WARNING };
  }

  return {
    workspace: toWorkspaceDTO(stored),
    isStale: false,
    warning: LOST_WORKSPACE_WARNING,
  };
}

export async function requireWorkspaceSession(
  cookieOrHeaders: string | null | undefined | HeaderSource,
): Promise<WorkspaceDTO> {
  const token = extractCookieToken(cookieOrHeaders);
  if (!token) {
    throw new UnauthorizedError('Active workspace session is required.');
  }

  const session = verifyWorkspaceSession(token);
  if (!session) {
    throw new UnauthorizedError('Invalid or expired workspace session.');
  }

  const repo = getRepository();
  const stored = await repo.getWorkspaceById(session.workspaceId);
  if (!stored) {
    throw new UnauthorizedError('Workspace no longer exists.');
  }

  return toWorkspaceDTO(stored);
}
