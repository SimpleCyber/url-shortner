import { NextRequest, NextResponse } from 'next/server';
import { getPublicBioPageBySlug } from '@/backend/services/bio-service';
import { toHttpErrorResponse } from '@/backend/services/errors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> },
): Promise<NextResponse> {
  try {
    const { slug } = await context.params;
    const bioPage = await getPublicBioPageBySlug(slug);
    return NextResponse.json(
      { bioPage },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store' },
      },
    );
  } catch (err) {
    const { status, body } = toHttpErrorResponse(err);
    return NextResponse.json(body, { status });
  }
}
