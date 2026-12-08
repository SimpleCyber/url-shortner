import QRCode from 'qrcode';
import {
  isSafeHttpUrl,
  normalizeAlias,
  qrQuerySchema,
} from '@/shared/validation';
import { getPublicAppUrl } from '../config/env';
import { ValidationError } from './errors';

export interface QrGenerateResult {
  format: 'svg' | 'png';
  contentType: 'image/svg+xml; charset=utf-8' | 'image/png';
  body: string | Buffer;
  resolvedTarget: string;
  download: boolean;
  filename: string;
}

export function resolveQrTargetUrl(target: string, origin?: string): string {
  const trimmed = target.trim();
  if (isSafeHttpUrl(trimmed)) {
    return trimmed;
  }

  const baseOrigin = (origin?.trim() || getPublicAppUrl()).replace(/\/+$/, '');
  const normalizedAlias = normalizeAlias(trimmed);
  return `${baseOrigin}/r/${normalizedAlias}`;
}

export function sanitizeQrFilename(
  target: string,
  format: 'svg' | 'png',
): string {
  const raw = target
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  const base = raw || 'short-link';
  return `qr-${base}.${format}`;
}

export async function generateQrCode(
  input: unknown,
  origin?: string,
): Promise<QrGenerateResult> {
  const parsed = qrQuerySchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message ?? 'Invalid QR code parameters.',
      parsed.error.flatten(),
    );
  }

  const { target, format, fg, bg, size, download } = parsed.data;
  const resolvedTarget = resolveQrTargetUrl(target, origin);
  const filename = sanitizeQrFilename(target, format);

  if (format === 'png') {
    const buffer = await QRCode.toBuffer(resolvedTarget, {
      type: 'png',
      width: size,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: fg,
        light: bg,
      },
    });
    return {
      format: 'png',
      contentType: 'image/png',
      body: buffer,
      resolvedTarget,
      download,
      filename,
    };
  }

  const svg = await QRCode.toString(resolvedTarget, {
    type: 'svg',
    width: size,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: fg,
      light: bg,
    },
  });

  return {
    format: 'svg',
    contentType: 'image/svg+xml; charset=utf-8',
    body: svg,
    resolvedTarget,
    download,
    filename,
  };
}
