'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FolderKanban,
  Link2,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { BitlyWordmark } from '@/frontend/components/BitlyIllustration';
import {
  CustomerLogosStrip,
  LandingInteractiveDemo,
} from '@/frontend/components/LandingInteractiveDemo';
import { WorkspaceGate } from '@/frontend/components/WorkspaceGate';

function HeroVectorDiagram() {
  return (
    <div className="relative mx-auto w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.04] p-6">
      <svg
        viewBox="0 0 360 240"
        className="w-full"
        role="img"
        aria-label="URL shortening, QR code, and analytics flow"
      >
        {/* Subtle grid dots */}
        <defs>
          <pattern id="heroDots" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="rgba(255,255,255,0.1)" />
          </pattern>
        </defs>
        <rect width="360" height="240" rx="12" fill="url(#heroDots)" />

        {/* Connector lines */}
        <path d="M180 54 L180 86" stroke="rgba(255,255,255,0.35)" strokeWidth="2" strokeDasharray="4 3" />
        <path d="M180 128 L100 166" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
        <path d="M180 128 L260 166" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />

        {/* Top Node: Long URL */}
        <rect x="40" y="18" width="280" height="36" rx="18" fill="#18181B" stroke="rgba(255,255,255,0.22)" />
        <text x="180" y="40" textAnchor="middle" fill="#D4D4D8" fontSize="11" fontFamily="monospace">
          https://acme.co/spring-launch?utm_source=web
        </text>

        {/* Center Node: Shorten Hub */}
        <rect x="112" y="86" width="136" height="42" rx="21" fill="#FFFFFF" />
        <circle cx="136" cy="107" r="12" fill="#111111" />
        <text x="136" y="111" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">
          L
        </text>
        <text x="192" y="111" textAnchor="middle" fill="#111111" fontSize="12" fontWeight="700">
          lnk.st/spring
        </text>

        {/* Bottom Left Card: Analytics */}
        <rect x="24" y="166" width="144" height="58" rx="10" fill="#18181B" stroke="rgba(255,255,255,0.16)" />
        <text x="38" y="186" fill="#A1A1AA" fontSize="10">
          Live Clicks
        </text>
        <text x="38" y="208" fill="#FFFFFF" fontSize="16" fontWeight="800">
          1,284
        </text>
        <text x="88" y="208" fill="#34D399" fontSize="11" fontWeight="700">
          +22%
        </text>

        {/* Bottom Right Card: QR + Privacy */}
        <rect x="192" y="166" width="144" height="58" rx="10" fill="#18181B" stroke="rgba(255,255,255,0.16)" />
        <rect x="206" y="180" width="28" height="28" rx="4" fill="#FFFFFF" />
        <rect x="210" y="184" width="8" height="8" rx="1" fill="#111111" />
        <rect x="222" y="184" width="8" height="8" rx="1" fill="#111111" />
        <rect x="210" y="196" width="8" height="8" rx="1" fill="#111111" />
        <rect x="222" y="196" width="4" height="4" fill="#111111" />
        <text x="244" y="192" fill="#FFFFFF" fontSize="11" fontWeight="700">
          QR Ready
        </text>
        <text x="244" y="207" fill="#A1A1AA" fontSize="9.5">
          SVG &amp; PNG
        </text>
      </svg>
    </div>
  );
}

export function LandingPage() {
  const [showWorkspaceModal, setShowWorkspaceModal] = useState(false);

  if (showWorkspaceModal) {
    return (
      <div className="relative">
        <div className="fixed right-6 top-6 z-50">
          <button
            type="button"
            onClick={() => setShowWorkspaceModal(false)}
            className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#111111] shadow-xs hover:bg-neutral-50"
          >
            &larr; Back to home
          </button>
        </div>
        <WorkspaceGate />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-[#111111]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Link href="/" aria-label="LinkStudio Home">
              <BitlyWordmark />
            </Link>
            <nav className="hidden items-center gap-6 text-sm font-semibold text-neutral-600 md:flex">
              <a href="#demo" className="transition hover:text-[#111111]">
                Live Demo
              </a>
              <a href="#features" className="transition hover:text-[#111111]">
                Features
              </a>
              <a href="#security" className="transition hover:text-[#111111]">
                Privacy
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/login"
              className="rounded-md px-3 py-2 text-sm font-semibold text-[#111111] transition hover:bg-neutral-100"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="hidden rounded-md border border-[#111111] px-3.5 py-2 text-sm font-semibold text-[#111111] transition hover:bg-neutral-100 sm:inline-flex"
            >
              Sign up Free
            </Link>
            <button
              type="button"
              onClick={() => setShowWorkspaceModal(true)}
              className="rounded-md bg-[#111111] px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-[#262626]"
            >
              Open Workspace
            </button>
          </div>
        </div>
      </header>

      {/* Monochrome Ink Hero */}
      <section className="bg-[#0D0D0D] px-4 py-14 text-white sm:px-6 sm:py-20">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-neutral-200">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Privacy-safe link intelligence · No raw IPs stored
            </span>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.1]">
              Short links, QR codes &amp; analytics — built for speed.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-neutral-300 sm:text-lg">
              Turn long URLs into clean branded links, generate custom SVG/PNG QR codes, track UTM
              campaigns, and publish Link-in-Bio pages in one modular workspace.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center gap-2 rounded-md bg-white px-5 py-3 text-sm font-bold text-[#111111] transition hover:bg-neutral-200"
              >
                <span>Get started for free</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setShowWorkspaceModal(true)}
                className="inline-flex items-center justify-center gap-2 rounded-md border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                <span>Open Workspace</span>
              </button>
              <a
                href="#demo"
                className="inline-flex items-center justify-center px-3 py-2 text-sm font-semibold text-neutral-300 underline decoration-white/30 underline-offset-4 transition hover:text-white"
              >
                Try interactive demo
              </a>
            </div>
          </div>

          <HeroVectorDiagram />
        </div>
      </section>

      {/* Customer SVG Logos Strip */}
      <section className="border-b border-[#E5E7EB] bg-white">
        <CustomerLogosStrip />
      </section>

      {/* Interactive Zero-API Internal Dashboard Demo */}
      <section id="demo" className="bg-[#F4F1EA] px-4 py-14 sm:px-6 sm:py-20">
        <div className="mx-auto mb-8 max-w-2xl text-center">
          <span className="inline-block rounded-full border border-[#D6D0C4] bg-white px-3 py-1 text-xs font-semibold text-[#111111]">
            Interactive Product Preview
          </span>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#111111] sm:text-3xl">
            Explore the workspace before you sign up
          </h2>
          <p className="mt-2 text-sm text-neutral-600 sm:text-base">
            Click through Home, Links, QR Studio, and Campaigns below — powered by instant local
            demo data with zero API calls.
          </p>
        </div>

        <LandingInteractiveDemo />
      </section>

      {/* Features Grid */}
      <section id="features" className="bg-[#FAFAFA] px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-[#111111] sm:text-3xl">
              Everything you need to share, track, and optimize links
            </h2>
            <p className="mt-2.5 text-sm text-neutral-600 sm:text-base">
              Built for fast campaign launches with clean modular architecture and privacy-first
              telemetry.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-lg border border-[#E5E7EB] bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-neutral-100 text-[#111111]">
                <Link2 className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#111111]">
                Custom Short Links &amp; Bulk Create
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                Create branded custom aliases, set expiration dates, protect links with passwords,
                or batch-create links from CSV.
              </p>
            </div>

            <div className="rounded-lg border border-[#E5E7EB] bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-neutral-100 text-[#111111]">
                <QrCode className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#111111]">Customizable QR Studio</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                Generate high-resolution SVG and PNG QR codes with custom foreground and background
                colors for print and digital campaigns.
              </p>
            </div>

            <div className="rounded-lg border border-[#E5E7EB] bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-neutral-100 text-[#111111]">
                <BarChart3 className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#111111]">Real-Time Click Analytics</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                Monitor 1d, 7d, and 30d engagement curves alongside device, browser, OS, referrer,
                and country breakdowns.
              </p>
            </div>

            <div className="rounded-lg border border-[#E5E7EB] bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-neutral-100 text-[#111111]">
                <FolderKanban className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#111111]">Campaign &amp; UTM Presets</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                Group links under campaigns with reusable{' '}
                <span className="font-mono text-xs">utm_source</span>,{' '}
                <span className="font-mono text-xs">utm_medium</span>, and{' '}
                <span className="font-mono text-xs">utm_campaign</span> defaults.
              </p>
            </div>

            <div className="rounded-lg border border-[#E5E7EB] bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-neutral-100 text-[#111111]">
                <Smartphone className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#111111]">Link-in-Bio Pages</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                Publish mobile-ready <span className="font-mono text-xs">/bio/your-slug</span>{' '}
                landing pages with tracked buttons and custom themes.
              </p>
            </div>

            <div className="rounded-lg border border-[#E5E7EB] bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-neutral-100 text-[#111111]">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#111111]">
                Auth &amp; Privacy-Safe Telemetry
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                Sign in with Google or Email, or open a workspace directly—with HMAC-hashed visitor
                IPs and strict Firestore rules.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section id="security" className="border-t border-[#E5E7EB] bg-white px-4 py-14 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-6 rounded-xl bg-[#F4F1EA] px-6 py-10 sm:flex-row sm:px-10">
          <div className="max-w-xl">
            <h2 className="text-xl font-bold text-[#111111] sm:text-2xl">
              Ready to shorten your first link?
            </h2>
            <ul className="mt-3 space-y-1.5 text-sm text-neutral-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Sign in with Google or Email, or create a workspace in seconds</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Track clicks, QR scans, and UTM campaigns in real time</span>
              </li>
            </ul>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/signup"
              className="rounded-md bg-[#111111] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#262626]"
            >
              Sign up Free
            </Link>
            <button
              type="button"
              onClick={() => setShowWorkspaceModal(true)}
              className="rounded-md border border-[#D4D4D8] bg-white px-5 py-2.5 text-sm font-semibold text-[#111111] transition hover:bg-neutral-50"
            >
              Enter Workspace
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
