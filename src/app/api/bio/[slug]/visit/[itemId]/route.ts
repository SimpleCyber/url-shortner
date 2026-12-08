import { NextRequest, NextResponse } from 'next/server';
import { visitBioItem } from '@/backend/services/bio-service';
import { NotFoundError, toHttpErrorResponse } from '@/backend/services/errors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function resolveRequestOrigin(req: NextRequest): string {
  const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  if (forwardedHost) {
    const proto =
      forwardedProto ||
      (forwardedHost.startsWith('localhost') || forwardedHost.startsWith('127.')
        ? 'http'
        : 'https');
    return `${proto}://${forwardedHost}`;
  }
  const origin = req.nextUrl.origin;
  if (origin && origin !== 'null' && !origin.includes('0.0.0.0')) {
    return origin;
  }
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  return req.url;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string; itemId: string }> },
): Promise<NextResponse> {
  try {
    const { slug, itemId } = await context.params;
    const result = await visitBioItem(slug, itemId, {
      headers: req.headers,
      inboundQuery: req.nextUrl.searchParams,
    });
    const response = NextResponse.redirect(result.destinationUrl, 302);
    response.headers.set('Cache-Control', 'no-store');
    return response;
  } catch (err) {
    const accept = req.headers.get('accept')?.toLowerCase() ?? '';
    if (err instanceof NotFoundError && !accept.includes('application/json')) {
      const target = new URL('/link-unavailable?reason=not-found', resolveRequestOrigin(req));
      const response = NextResponse.redirect(target, 307);
      response.headers.set('Cache-Control', 'no-store');
      return response;
    }
    const { status, body } = toHttpErrorResponse(err);
    return NextResponse.json(body, {
      status,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
