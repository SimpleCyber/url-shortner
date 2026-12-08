'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { HEX_COLOR_REGEX } from '@/shared/constants';
import type { BioTheme, PublicBioPageDTO } from '@/shared/types';
import { apiClient, ApiClientError } from '@/frontend/lib/api-client';

const THEME_BG: Record<BioTheme, string> = {
  light: 'bg-[#F4F6FA] text-slate-900',
  ocean: 'bg-gradient-to-b from-sky-50 via-blue-50 to-indigo-100 text-slate-900',
  sunset: 'bg-gradient-to-b from-amber-50 via-orange-50 to-rose-100 text-slate-900',
  slate: 'bg-slate-950 text-white',
};

export function PublicBioPage({ slug }: { slug: string }) {
  const [bioPage, setBioPage] = useState<PublicBioPageDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);

    apiClient
      .getPublicBio(slug)
      .then((res) => {
        if (!active) return;
        setBioPage(res.bioPage);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiClientError && err.status === 404) {
          setNotFound(true);
        } else {
          setNotFound(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#F4F6FA] px-4">
        <p className="text-sm font-medium text-slate-500">Loading bio page...</p>
      </div>
    );
  }

  if (notFound || !bioPage) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[#F4F6FA] px-4 text-center">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EE6123] text-xl font-bold text-white">
            b
          </div>
          <h1 className="text-xl font-bold text-slate-900">Bio page not found</h1>
          <p className="mt-2 text-sm text-slate-600">
            The link-in-bio page <span className="font-mono">/bio/{slug}</span> does not
            exist or has been moved.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#2A5BD7] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E46B3]"
          >
            Go to Studio
          </Link>
        </div>
      </div>
    );
  }

  const buttonColor = HEX_COLOR_REGEX.test(bioPage.accentColor)
    ? bioPage.accentColor
    : '#2A5BD7';
  const activeItems = bioPage.items
    .filter((item) => item.isActive)
    .slice()
    .sort((a, b) => a.order - b.order);

  return (
    <div
      className={`flex min-h-screen w-full flex-col items-center px-4 py-12 ${THEME_BG[bioPage.theme]}`}
    >
      <main className="w-full max-w-md space-y-6 text-center">
        <div className="flex flex-col items-center">
          <div
            style={{ backgroundColor: buttonColor }}
            className="flex h-20 w-20 items-center justify-center rounded-full text-3xl font-extrabold text-white shadow-md"
          >
            {bioPage.title.trim().charAt(0).toUpperCase() || 'B'}
          </div>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight">{bioPage.title}</h1>
          {bioPage.bio && (
            <p className="mt-2 max-w-sm text-sm leading-relaxed opacity-80">
              {bioPage.bio}
            </p>
          )}
        </div>

        <div className="space-y-3">
          {activeItems.map((item) => (
            <a
              key={item.id}
              href={`/api/bio/${encodeURIComponent(bioPage.slug)}/visit/${encodeURIComponent(item.id)}`}
              style={{ backgroundColor: buttonColor }}
              className="flex w-full items-center justify-between gap-3 rounded-2xl px-5 py-3.5 text-left text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
            >
              <span className="min-w-0 flex-1 truncate text-center">{item.label}</span>
              <ExternalLink className="h-4 w-4 shrink-0 opacity-80" />
            </a>
          ))}
          {activeItems.length === 0 && (
            <p className="rounded-2xl border border-current/15 p-6 text-sm opacity-70">
              No links published yet.
            </p>
          )}
        </div>

        <footer className="pt-6 text-xs opacity-60">
          Powered by Bitly Studio • <Link href="/" className="underline">Create your own</Link>
        </footer>
      </main>
    </div>
  );
}
