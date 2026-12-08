'use client';

import React from 'react';
import { BarChart2, Link2, Share2 } from 'lucide-react';

export function BitlyWordmark({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src="/logo.png"
        alt="Brand logo"
        className="h-8 w-8 shrink-0 rounded-lg object-contain"
      />
    );
  }
  return (
    <span className="inline-flex items-center gap-2 select-none">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.png"
        alt="Brand logo"
        className="h-8 w-8 shrink-0 rounded-lg object-contain"
      />
      <span className="text-lg font-extrabold tracking-tight text-[#111111]">LinkStudio</span>
    </span>
  );
}

export function BitlyShortenDiagram({
  caption = "Short links that can be tracked, customized, and even redirected? That's big.",
}: {
  caption?: string;
}) {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#F4F1EA] px-8 py-12">
      <div className="relative flex w-full max-w-md flex-col items-center">
        {/* Left floating card: Total Engagements */}
        <div className="pointer-events-none absolute -left-2 top-8 hidden rounded-md border border-[#E6E1D6] bg-white/95 px-3 py-2 shadow-sm sm:block">
          <p className="text-[10px] font-medium text-neutral-500">Total Engagements</p>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span className="text-sm font-bold tabular-nums text-[#111111]">879</span>
            <span className="text-[10px] font-semibold text-emerald-600">+10%</span>
          </div>
        </div>

        {/* Left bottom floating card: Top Links */}
        <div className="pointer-events-none absolute -left-1 bottom-2 hidden w-28 rounded-md border border-[#E6E1D6] bg-white/95 px-2.5 py-2 shadow-sm sm:block">
          <p className="text-[9px] font-semibold text-neutral-500">Top Links</p>
          <div className="mt-1.5 space-y-1">
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#111111]" />
              <span className="h-1.5 w-14 rounded bg-neutral-200" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-neutral-400" />
              <span className="h-1.5 w-10 rounded bg-neutral-200" />
            </div>
          </div>
        </div>

        {/* Right floating pill: Share social */}
        <div className="pointer-events-none absolute -right-2 top-16 hidden items-center gap-1.5 rounded-md border border-[#E6E1D6] bg-white/95 px-2.5 py-1.5 shadow-sm sm:flex">
          <Share2 className="h-3 w-3 text-[#111111]" />
          <span className="text-[10px] font-medium text-neutral-600">Share social</span>
        </div>

        {/* Right bottom floating card: Total Clicks */}
        <div className="pointer-events-none absolute -right-1 bottom-1 hidden rounded-md border border-[#E6E1D6] bg-white/95 px-3 py-2 shadow-sm sm:block">
          <p className="text-[10px] font-medium text-neutral-500">Total Clicks</p>
          <p className="mt-0.5 text-sm font-bold tabular-nums text-[#111111]">1,854</p>
        </div>

        {/* Decorative star/sparkle marks */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="absolute left-12 top-0 h-4 w-4 text-[#111111]"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="absolute right-10 top-6 h-3.5 w-3.5 text-[#111111]"
          fill="currentColor"
        >
          <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2L12 2z" />
        </svg>

        {/* Central Flow: Long URL -> Shorten -> Short Link */}
        <div className="relative z-10 flex flex-col items-center">
          {/* Top Long URL Pill */}
          <div className="rounded-full border border-[#111111] bg-white px-5 py-2 shadow-xs">
            <span className="font-mono text-xs font-medium text-[#111111]">
              https://your.super.long.url
            </span>
          </div>

          {/* Connector Line */}
          <div className="h-6 w-px bg-[#111111]/60" />

          {/* Center Ink Shorten Pill with Mascot Logo */}
          <div className="flex items-center gap-2 rounded-full bg-[#111111] py-1.5 pl-4 pr-2 text-white shadow-sm">
            <span className="text-xs font-semibold tracking-wide">Shorten</span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white p-0.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="" className="h-full w-full object-contain" />
            </span>
          </div>

          {/* Connector Line */}
          <div className="h-6 w-px bg-[#111111]/60" />

          {/* Bottom Short Link Pill */}
          <div className="flex items-center gap-2.5 rounded-full border-[1.5px] border-[#111111] bg-white py-1.5 pl-2 pr-3 shadow-xs">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#111111] text-white">
              <Link2 className="h-3.5 w-3.5" />
            </span>
            <span className="font-mono text-xs font-bold text-[#111111]">lnk.st/3MqL8s0</span>
            <span className="flex h-6 w-6 items-center justify-center rounded bg-neutral-100 text-neutral-700">
              <BarChart2 className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </div>

      <p className="mt-10 max-w-xs text-center text-sm font-semibold leading-snug text-[#111111]">
        {caption}
      </p>
    </div>
  );
}
