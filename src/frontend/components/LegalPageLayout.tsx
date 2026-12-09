'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export function LegalPageLayout({
  eyebrow,
  title,
  updatedAt,
  children,
}: {
  eyebrow: string;
  title: string;
  updatedAt: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#05070D] text-white selection:bg-[#5B8DEF]/30">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#05070D]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 text-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="LinkStudio"
              className="h-7 w-7 rounded-lg bg-white p-0.5 object-contain"
            />
            <span className="text-lg font-bold tracking-tight">LinkStudio</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400 transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to home</span>
            </Link>
            <Link
              href="/login"
              className="rounded-md border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/10"
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <span className="inline-block rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#8CB4FF]">
          {eyebrow}
        </span>
        <h1 className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-5xl">
          {title}
        </h1>
        <p className="mt-2 text-xs text-neutral-500">Last updated: {updatedAt}</p>

        <div className="mt-10 space-y-6 text-sm leading-relaxed text-neutral-300">{children}</div>
      </main>

      {/* Minimal Cosmic Footer */}
      <footer className="border-t border-white/[0.08] bg-[#05070D] py-8">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 text-xs text-neutral-500 sm:flex-row sm:px-6">
          <p>&copy; 2026 LinkStudio. Privacy-safe URL &amp; campaign telemetry.</p>
          <div className="flex items-center gap-5">
            <Link href="/terms" className="transition hover:text-white">
              Terms of Use
            </Link>
            <Link href="/privacy" className="transition hover:text-white">
              Privacy Policy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
