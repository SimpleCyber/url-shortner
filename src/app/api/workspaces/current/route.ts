import { NextRequest, NextResponse } from 'next/server';
import { WORKSPACE_SESSION_COOKIE_NAME } from '@/shared/constants';
import { toHttpErrorResponse } from '@/backend/services/errors';
import { getClearedSessionCookieOptions } from '@/backend/services/security';
import { getCurrentWorkspace } from '@/backend/services/workspace-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const token = req.cookies.get(WORKSPACE_SESSION_COOKIE_NAME)?.value ?? null;
    const result = await getCurrentWorkspace(token);
    const response = NextResponse.json(
      {
        workspace: result.workspace,
        warning: result.warning,
      },
      { status: 200 },
    );

    if (result.isStale) {
      const cleared = getClearedSessionCookieOptions();
      response.cookies.set(cleared.name, '', cleared);
    }

    return response;
  } catch (err) {
    const { status, body } = toHttpErrorResponse(err);
    return NextResponse.json(body, { status });
  }
}
