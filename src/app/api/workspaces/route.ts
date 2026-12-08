import { NextRequest, NextResponse } from 'next/server';
import { RateLimitError, toHttpErrorResponse } from '@/backend/services/errors';
import { getSessionCookieOptions } from '@/backend/services/security';
import { createWorkspace } from '@/backend/services/workspace-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest): Promise<NextResponse> {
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
    const result = await createWorkspace(payload, req.headers);
    const response = NextResponse.json(
      {
        workspace: result.workspace,
        warning: result.warning,
      },
      { status: 201 },
    );
    const cookieOpts = getSessionCookieOptions();
    response.cookies.set(cookieOpts.name, result.sessionToken, cookieOpts);
    return response;
  } catch (err) {
    const { status, body } = toHttpErrorResponse(err);
    const response = NextResponse.json(body, { status });
    if (err instanceof RateLimitError) {
      response.headers.set('Retry-After', String(err.retryAfterSeconds));
    }
    return response;
  }
}
