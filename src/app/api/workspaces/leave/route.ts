import { NextResponse } from 'next/server';
import { getClearedSessionCookieOptions } from '@/backend/services/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(): Promise<NextResponse> {
  const response = NextResponse.json({ ok: true }, { status: 200 });
  const cleared = getClearedSessionCookieOptions();
  response.cookies.set(cleared.name, '', cleared);
  return response;
}
