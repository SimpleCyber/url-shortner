'use client';

import React, { useMemo, useState } from 'react';
import { Link2 } from 'lucide-react';
import { normalizeDestinationUrl } from '@/shared/validation';

export function extractHostname(rawUrl: string): string | null {
  const normalized = normalizeDestinationUrl(rawUrl);
  if (!normalized) return null;
  try {
    const parsed = new URL(normalized);
    if ((parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname.includes('.')) {
      return parsed.hostname;
    }
    return null;
  } catch {
    return null;
  }
}

export function SiteFavicon({
  url,
  className = 'h-5 w-5',
}: {
  url: string;
  className?: string;
}) {
  const hostname = useMemo(() => extractHostname(url), [url]);
  const [failedHost, setFailedHost] = useState<string | null>(null);

  if (!hostname || failedHost === hostname) {
    return <Link2 className={`${className} shrink-0 text-neutral-400`} />;
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=64`}
      alt=""
      onError={() => setFailedHost(hostname)}
      className={`${className} shrink-0 rounded-xs object-contain`}
    />
  );
}
