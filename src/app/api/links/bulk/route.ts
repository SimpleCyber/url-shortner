import { NextRequest, NextResponse } from 'next/server';
import { WORKSPACE_SESSION_COOKIE_NAME } from '@/shared/constants';
import { toHttpErrorResponse, UnauthorizedError } from '@/backend/services/errors';
import { bulkCreateLinks } from '@/backend/services/link-service';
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

export async function POST(req: NextRequest): Promise<NextResponse> {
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
    const result = await bulkCreateLinks(workspaceId, payload);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return buildErrorResponse(err, Boolean(token));
  }
}
