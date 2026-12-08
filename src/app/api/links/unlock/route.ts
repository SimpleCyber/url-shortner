import { NextRequest, NextResponse } from 'next/server';
import { RateLimitError, toHttpErrorResponse } from '@/backend/services/errors';
import { unlockAlias } from '@/backend/services/link-service';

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
    const result = await unlockAlias(payload, req.headers);
    return NextResponse.json(
      { destinationUrl: result.destinationUrl },
      { status: 200 },
    );
  } catch (err) {
    const { status, body } = toHttpErrorResponse(err);
    const response = NextResponse.json(body, { status });
    if (err instanceof RateLimitError) {
      response.headers.set('Retry-After', String(err.retryAfterSeconds));
    }
    return response;
  }
}
