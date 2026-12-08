import { NextRequest, NextResponse } from 'next/server';
import { toHttpErrorResponse } from '@/backend/services/errors';
import { generateQrCode } from '@/backend/services/qr-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function resolveRequestOrigin(req: NextRequest): string | undefined {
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

  const host = req.headers.get('host')?.trim();
  if (host) {
    const proto = host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https';
    return `${proto}://${host}`;
  }

  return undefined;
}

function readOptionalParam(sp: URLSearchParams, key: string): string | undefined {
  const val = sp.get(key);
  if (val === null || val === '') return undefined;
  return val;
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const sp = req.nextUrl.searchParams;
    const input = {
      target: sp.get('target') ?? '',
      format: readOptionalParam(sp, 'format'),
      fg: readOptionalParam(sp, 'fg'),
      bg: readOptionalParam(sp, 'bg'),
      size: readOptionalParam(sp, 'size'),
      download: readOptionalParam(sp, 'download'),
    };

    const origin = resolveRequestOrigin(req);
    const result = await generateQrCode(input, origin);

    const headers = new Headers({
      'Content-Type': result.contentType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=300',
    });

    if (result.download) {
      headers.set('Content-Disposition', `attachment; filename="${result.filename}"`);
    }

    const body =
      typeof result.body === 'string' ? result.body : new Uint8Array(result.body);

    return new NextResponse(body, {
      status: 200,
      headers,
    });
  } catch (err) {
    const { status, body } = toHttpErrorResponse(err);
    return NextResponse.json(body, { status });
  }
}
