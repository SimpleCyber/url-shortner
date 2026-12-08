import { NextRequest, NextResponse } from 'next/server';
import { toHttpErrorResponse } from '@/backend/services/errors';
import { resolveAlias } from '@/backend/services/link-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const UTM_QUERY_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
] as const;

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

function wantsJsonResponse(req: NextRequest): boolean {
  const accept = req.headers.get('accept')?.toLowerCase() ?? '';
  return accept.includes('application/json');
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ alias: string }> },
): Promise<NextResponse> {
  try {
    const { alias } = await context.params;
    const result = await resolveAlias(alias, {
      headers: req.headers,
      inboundQuery: req.nextUrl.searchParams,
    });

    const isJson = wantsJsonResponse(req);

    if (result.status === 'not_found') {
      if (isJson) {
        return NextResponse.json(
          { error: 'Short link not found.', code: 'NOT_FOUND' },
          { status: 404, headers: { 'Cache-Control': 'no-store' } },
        );
      }
      const target = new URL('/link-unavailable?reason=not-found', resolveRequestOrigin(req));
      const response = NextResponse.redirect(target, 307);
      response.headers.set('Cache-Control', 'no-store');
      return response;
    }

    if (result.status === 'gone') {
      if (isJson) {
        return NextResponse.json(
          {
            error:
              result.reason === 'expired'
                ? 'This short link has expired.'
                : 'This short link is currently inactive.',
            code: 'GONE',
            reason: result.reason,
          },
          { status: 410, headers: { 'Cache-Control': 'no-store' } },
        );
      }
      const target = new URL(
        `/link-unavailable?reason=${encodeURIComponent(result.reason)}`,
        resolveRequestOrigin(req),
      );
      const response = NextResponse.redirect(target, 307);
      response.headers.set('Cache-Control', 'no-store');
      return response;
    }

    if (result.status === 'unlock_required') {
      if (isJson) {
        return NextResponse.json(
          {
            error: 'Password required to unlock this link.',
            code: 'UNLOCK_REQUIRED',
            alias: result.alias,
          },
          { status: 401, headers: { 'Cache-Control': 'no-store' } },
        );
      }
      const unlockUrl = new URL(
        `/unlock/${encodeURIComponent(result.alias)}`,
        resolveRequestOrigin(req),
      );
      for (const key of UTM_QUERY_KEYS) {
        const value = req.nextUrl.searchParams.get(key);
        if (value) {
          unlockUrl.searchParams.set(key, value);
        }
      }
      const response = NextResponse.redirect(unlockUrl, 307);
      response.headers.set('Cache-Control', 'no-store');
      return response;
    }

    const response = NextResponse.redirect(result.destinationUrl, 302);
    response.headers.set('Cache-Control', 'no-store');
    return response;
  } catch (err) {
    const { status, body } = toHttpErrorResponse(err);
    return NextResponse.json(body, {
      status,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
