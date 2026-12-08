import { NextResponse } from 'next/server';
import { getStorageDriver } from '@/backend/config/env';
import { toHttpErrorResponse } from '@/backend/services/errors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(): Promise<NextResponse> {
  try {
    const driver = getStorageDriver();
    return NextResponse.json({ ok: true, driver }, { status: 200 });
  } catch (err) {
    const { status, body } = toHttpErrorResponse(err);
    return NextResponse.json(body, { status });
  }
}
