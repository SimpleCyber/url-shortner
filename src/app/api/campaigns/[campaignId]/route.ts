import { NextRequest, NextResponse } from 'next/server';
import { WORKSPACE_SESSION_COOKIE_NAME } from '@/shared/constants';
import {
  deleteCampaign,
  getCampaign,
  updateCampaign,
} from '@/backend/services/campaign-service';
import { toHttpErrorResponse, UnauthorizedError } from '@/backend/services/errors';
import { getClearedSessionCookieOptions } from '@/backend/services/security';
import { requireWorkspaceSession } from '@/backend/services/workspace-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function buildErrorResponse(err: unknown, hasCookie: boolean): NextResponse {
  const { status, body } = toHttpErrorResponse(err);
  const response = NextResponse.json(body, { status });
  if (hasCookie && err instanceof UnauthorizedError) {
    const cleared = getClearedSessionCookieOptions();
    response.cookies.set(cleared.name, '', cleared);
  }
  return response;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ campaignId: string }> },
): Promise<NextResponse> {
  const token = req.cookies.get(WORKSPACE_SESSION_COOKIE_NAME)?.value ?? null;
  try {
    const workspace = await requireWorkspaceSession(token);
    const { campaignId } = await context.params;
    const campaign = await getCampaign(workspace.id, campaignId);
    return NextResponse.json({ campaign }, { status: 200 });
  } catch (err) {
    return buildErrorResponse(err, Boolean(token));
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ campaignId: string }> },
): Promise<NextResponse> {
  const token = req.cookies.get(WORKSPACE_SESSION_COOKIE_NAME)?.value ?? null;
  let workspaceId: string;
  try {
    const workspace = await requireWorkspaceSession(token);
    workspaceId = workspace.id;
  } catch (err) {
    return buildErrorResponse(err, Boolean(token));
  }

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.', code: 'INVALID_JSON' },
      { status: 400 },
    );
  }

  try {
    const { campaignId } = await context.params;
    const campaign = await updateCampaign(workspaceId, campaignId, payload);
    return NextResponse.json({ campaign }, { status: 200 });
  } catch (err) {
    return buildErrorResponse(err, Boolean(token));
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ campaignId: string }> },
): Promise<NextResponse> {
  const token = req.cookies.get(WORKSPACE_SESSION_COOKIE_NAME)?.value ?? null;
  try {
    const workspace = await requireWorkspaceSession(token);
    const { campaignId } = await context.params;
    await deleteCampaign(workspace.id, campaignId);
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    return buildErrorResponse(err, Boolean(token));
  }
}
