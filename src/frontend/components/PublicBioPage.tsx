'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, ExternalLink, Share2, Sparkles } from 'lucide-react';
import { HEX_COLOR_REGEX } from '@/shared/constants';
import type { BioTheme, PublicBioPageDTO } from '@/shared/types';
import { apiClient, ApiClientError } from '@/frontend/lib/api-client';
import { BioAvatar } from '@/frontend/components/BioAvatar';
import { extractHostname, SiteFavicon } from '@/frontend/components/SiteFavicon';

const THEME_STYLES: Record<
  BioTheme,
  {
    page: string;
    button: string;
    shareBtn: string;
    footerPill: string;
    muted: string;
  }
> = {
  light: {
    page: 'bg-[#F4F6FA] text-[#0B1736]',
    button:
      'bg-white text-[#0B1736] border border-[#E2E7F0] shadow-[0_2px_10px_rgba(11,23,54,0.05)] hover:shadow-[0_6px_20px_rgba(11,23,54,0.1)]',
    shareBtn: 'bg-white text-[#0B1736] border border-[#E2E7F0] hover:bg-slate-50',
    footerPill: 'bg-white text-[#0B1736] border border-[#E2E7F0] hover:bg-slate-50',
    muted: 'text-slate-500',
  },
  ocean: {
    page: 'bg-gradient-to-b from-[#E0F2FE] via-[#DBEAFE] to-[#C7D2FE] text-[#0B1736]',
    button:
      'bg-white/95 text-[#0B1736] border border-white/80 shadow-[0_4px_14px_rgba(37,99,235,0.08)] hover:bg-white hover:shadow-[0_8px_24px_rgba(37,99,235,0.14)]',
    shareBtn: 'bg-white/85 text-[#0B1736] border border-white/80 hover:bg-white',
    footerPill: 'bg-white/85 text-[#0B1736] border border-white/80 hover:bg-white',
    muted: 'text-slate-600',
  },
  sunset: {
    page: 'bg-gradient-to-b from-[#FEF3C7] via-[#FFE4E6] to-[#FECDD3] text-[#0B1736]',
    button:
      'bg-white/95 text-[#0B1736] border border-white/80 shadow-[0_4px_14px_rgba(225,29,72,0.08)] hover:bg-white hover:shadow-[0_8px_24px_rgba(225,29,72,0.14)]',
    shareBtn: 'bg-white/85 text-[#0B1736] border border-white/80 hover:bg-white',
    footerPill: 'bg-white/85 text-[#0B1736] border border-white/80 hover:bg-white',
    muted: 'text-slate-600',
  },
  slate: {
    page: 'bg-[#090C12] text-white',
    button:
      'bg-[#171C26] text-white border border-white/10 shadow-[0_4px_16px_rgba(0,0,0,0.4)] hover:bg-[#1E2430] hover:border-white/20',
    shareBtn: 'bg-white/10 text-white border border-white/15 hover:bg-white/15',
    footerPill: 'bg-white/10 text-white border border-white/15 hover:bg-white/15',
    muted: 'text-neutral-400',
  },
};

export function PublicBioPage({ slug }: { slug: string }) {
  const [bioPage, setBioPage] = useState<PublicBioPageDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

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

  const handleShareCopy = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#F4F6FA] px-4">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="LinkStudio" className="h-6 w-6 animate-pulse object-contain" />
          <span>Loading bio page...</span>
        </div>
      </div>
    );
  }

  if (notFound || !bioPage) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[#F4F6FA] px-4 text-center">
        <div className="max-w-md rounded-2xl border border-[#E2E7F0] bg-white p-8 shadow-sm">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="LinkStudio" className="h-full w-full object-contain" />
          </div>
          <h1 className="text-xl font-bold text-[#0B1736]">Bio page not found</h1>
          <p className="mt-2 text-sm text-slate-600">
            The link-in-bio page <span className="font-mono">/bio/{slug}</span> does not
            exist or has been moved.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#2A5BD7] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1E46B3]"
          >
            Go to LinkStudio
          </Link>
        </div>
      </div>
    );
  }

  const accentColor = HEX_COLOR_REGEX.test(bioPage.accentColor)
    ? bioPage.accentColor
    : '#2A5BD7';
  const activeItems = bioPage.items
    .filter((item) => item.isActive)
    .slice()
    .sort((a, b) => a.order - b.order);
  const styles = THEME_STYLES[bioPage.theme];

  return (
    <div
      className={`relative flex min-h-screen w-full flex-col items-center justify-between px-4 pb-10 pt-6 sm:px-6 sm:pt-8 ${styles.page}`}
    >
      {/* Top Bar with Floating Share Button (Linktree style) */}
      <div className="mx-auto flex w-full max-w-[680px] items-center justify-end">
        <button
          type="button"
          onClick={handleShareCopy}
          aria-label="Share bio page link"
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold shadow-xs backdrop-blur-md transition ${styles.shareBtn}`}
        >
          {copiedShare ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-500" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5" />
              <span>Share</span>
            </>
          )}
        </button>
      </div>

      {/* Main Centered Linktree Stack */}
      <main className="mx-auto my-6 flex w-full max-w-[580px] flex-1 flex-col items-center">
        {/* Profile Header */}
        <div className="flex flex-col items-center text-center">
          <BioAvatar
            title={bioPage.title}
            accentColor={accentColor}
            avatarType={bioPage.avatarType}
            avatarValue={bioPage.avatarValue}
            fallbackWebsiteUrl={activeItems[0]?.url}
            sizeClass="h-24 w-24"
            textSizeClass="text-3xl"
          />

          <h1 className="mt-4 text-xl font-extrabold tracking-tight sm:text-2xl">
            {bioPage.title}
          </h1>
          <p className={`mt-0.5 font-mono text-xs ${styles.muted}`}>@{bioPage.slug}</p>

          {bioPage.bio && (
            <p className={`mt-2.5 max-w-md text-sm leading-relaxed ${styles.muted}`}>
              {bioPage.bio}
            </p>
          )}
        </div>

        {/* Full-Width Linktree Buttons */}
        <div className="mt-8 w-full space-y-3.5">
          {activeItems.map((item) => {
            const host = extractHostname(item.url);
            return (
              <a
                key={item.id}
                href={`/api/bio/${encodeURIComponent(bioPage.slug)}/visit/${encodeURIComponent(item.id)}`}
                className={`group flex min-h-[58px] w-full items-center justify-between gap-3 rounded-full px-3.5 py-2.5 transition-all duration-150 hover:scale-[1.015] ${styles.button}`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100/90 ring-1 ring-slate-200/60">
                  <SiteFavicon url={item.url} className="h-5 w-5" />
                </span>

                <span className="min-w-0 flex-1 text-center">
                  <span className="block truncate text-sm font-semibold sm:text-[15px]">
                    {item.label}
                  </span>
                  {host && (
                    <span className={`block truncate text-[11px] ${styles.muted}`}>{host}</span>
                  )}
                </span>

                <span
                  style={{ color: accentColor }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full opacity-70 transition group-hover:opacity-100"
                >
                  <ExternalLink className="h-4 w-4" />
                </span>
              </a>
            );
          })}

          {activeItems.length === 0 && (
            <p className={`rounded-2xl border border-dashed border-current/20 p-6 text-center text-xs ${styles.muted}`}>
              No links published yet.
            </p>
          )}
        </div>
      </main>

      {/* Bottom Linktree-style CTA Pill */}
      <footer className="pt-8">
        <Link
          href="/"
          className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold shadow-sm backdrop-blur-md transition ${styles.footerPill}`}
        >
          <Sparkles className="h-3.5 w-3.5" style={{ color: accentColor }} />
          <span>Join {bioPage.title} on LinkStudio</span>
        </Link>
      </footer>
    </div>
  );
}
