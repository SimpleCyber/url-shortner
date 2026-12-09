import { createHash } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { WORKSPACE_SESSION_COOKIE_NAME } from '@/shared/constants';
import { toHttpErrorResponse } from '@/backend/services/errors';
import { requireWorkspaceSession } from '@/backend/services/workspace-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
]);

function getCloudinaryCredentials(): {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
} | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (cloudName && apiKey && apiSecret) {
    return { cloudName, apiKey, apiSecret };
  }

  const rawUrl = process.env.CLOUDINARY_URL?.trim();
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.hostname && parsed.username && parsed.password) {
        return {
          cloudName: parsed.hostname,
          apiKey: decodeURIComponent(parsed.username),
          apiSecret: decodeURIComponent(parsed.password),
        };
      }
    } catch {
      return null;
    }
  }
  return null;
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const token = req.cookies.get(WORKSPACE_SESSION_COOKIE_NAME)?.value ?? null;
  try {
    await requireWorkspaceSession(token);
  } catch (err) {
    const { status, body } = toHttpErrorResponse(err);
    return NextResponse.json(body, { status });
  }

  const creds = getCloudinaryCredentials();
  if (!creds) {
    return NextResponse.json(
      { error: 'Cloudinary is not configured on the server.', code: 'CLOUDINARY_UNCONFIGURED' },
      { status: 500 },
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: 'Expected multipart form-data with an image file.', code: 'INVALID_FORM' },
      { status: 400 },
    );
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: 'Image file is required.', code: 'FILE_REQUIRED' },
      { status: 400 },
    );
  }

  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: 'Only PNG, JPG, WebP, GIF, or SVG images are supported.', code: 'INVALID_FILE_TYPE' },
      { status: 400 },
    );
  }

  if (file.size > MAX_AVATAR_BYTES) {
    return NextResponse.json(
      { error: 'Avatar image must be 2 MB or smaller.', code: 'FILE_TOO_LARGE' },
      { status: 400 },
    );
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const folder = 'linkstudio-avatars';
  const signaturePayload = `folder=${folder}&timestamp=${timestamp}${creds.apiSecret}`;
  const signature = createHash('sha1').update(signaturePayload).digest('hex');

  const uploadBody = new FormData();
  uploadBody.append('file', file);
  uploadBody.append('api_key', creds.apiKey);
  uploadBody.append('timestamp', timestamp);
  uploadBody.append('folder', folder);
  uploadBody.append('signature', signature);

  try {
    const cloudRes = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(creds.cloudName)}/image/upload`,
      {
        method: 'POST',
        body: uploadBody,
      },
    );
    const json = (await cloudRes.json().catch(() => ({}))) as {
      secure_url?: string;
      error?: { message?: string };
    };

    if (!cloudRes.ok || !json.secure_url) {
      return NextResponse.json(
        {
          error: json.error?.message || 'Cloudinary upload failed.',
          code: 'UPLOAD_FAILED',
        },
        { status: 502 },
      );
    }

    return NextResponse.json({ url: json.secure_url }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'Unable to reach Cloudinary upload service.', code: 'UPLOAD_ERROR' },
      { status: 502 },
    );
  }
}
