import { NextRequest, NextResponse } from 'next/server';
import { WORKSPACE_SESSION_COOKIE_NAME } from '@/shared/constants';
import { getAnalyticsSummary } from '@/backend/services/analytics-service';
import { toHttpErrorResponse, UnauthorizedError } from '@/backend/services/errors';
import { getClearedSessionCookieOptions } from '@/backend/services/security';
import { requireWorkspaceSession } from '@/backend/services/workspace-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function readOptionalParam(sp: URLSearchParams, key: string): string | undefined {
  const val = sp.get(key);
  if (val === null || val === '') return undefined;
  return val;
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const token = req.cookies.get(WORKSPACE_SESSION_COOKIE_NAME)?.value ?? null;
  try {
    const workspace = await requireWorkspaceSession(token);
    const sp = req.nextUrl.searchParams;
    const summary = await getAnalyticsSummary(workspace.id, {
      window: readOptionalParam(sp, 'window'),
      linkId: readOptionalParam(sp, 'linkId'),
      campaignId: readOptionalParam(sp, 'campaignId'),
    });
    return NextResponse.json(summary, {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (err) {
    const { status, body } = toHttpErrorResponse(err);
    const response = NextResponse.json(body, { status });
    if (token && err instanceof UnauthorizedError) {
      const cleared = getClearedSessionCookieOptions();
      response.cookies.set(cleared.name, '', cleared);
    }
    return response;
  }
}
