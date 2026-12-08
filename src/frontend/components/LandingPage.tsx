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
import { WorkspaceGate } from '@/frontend/components/WorkspaceGate';

export function LandingPage() {
  const [showWorkspaceModal, setShowWorkspaceModal] = useState(false);

  if (showWorkspaceModal) {
    return (
      <div className="relative">
        <div className="fixed right-6 top-6 z-50">
          <button
            type="button"
            onClick={() => setShowWorkspaceModal(false)}
            className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1736] shadow-xs hover:bg-slate-50"
          >
            &larr; Back to home
          </button>
        </div>
        <WorkspaceGate />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-[#0B1736]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#E2E7F0] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Link href="/" aria-label="Bitly Studio Home">
              <BitlyWordmark />
            </Link>
            <nav className="hidden items-center gap-6 text-sm font-semibold text-slate-600 md:flex">
              <a href="#features" className="transition hover:text-[#0B1736]">
                Platform
              </a>
              <a href="#features" className="transition hover:text-[#0B1736]">
                QR Codes
              </a>
              <a href="#features" className="transition hover:text-[#0B1736]">
                Analytics
              </a>
              <a href="#security" className="transition hover:text-[#0B1736]">
                Privacy
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/login"
              className="rounded-md px-3 py-2 text-sm font-semibold text-[#0B1736] transition hover:bg-slate-100"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="hidden rounded-md border border-[#2A5BD7] px-3.5 py-2 text-sm font-semibold text-[#2A5BD7] transition hover:bg-[#EEF4FF] sm:inline-flex"
            >
              Sign up Free
            </Link>
            <button
              type="button"
              onClick={() => setShowWorkspaceModal(true)}
              className="rounded-md bg-[#2A5BD7] px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-[#1E46B3]"
            >
              Open Workspace
            </button>
          </div>
        </div>
      </header>

      {/* Deep Navy Bitly Hero */}
      <section className="bg-[#031F39] px-4 py-16 text-white sm:px-6 sm:py-24">
        <div className="mx-auto max-w-4xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-[#FDE68A]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#EE6123]" />
            Privacy-safe link intelligence · No raw IPs stored
          </span>

          <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Build stronger digital connections
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Use our URL shortener, QR Codes, UTM campaign builder, and Link-in-Bio pages to engage
            your audience and measure every click in one clean workspace.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/signup"
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#2A5BD7] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#1E46B3] sm:w-auto"
            >
              <span>Get started for free</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => setShowWorkspaceModal(true)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/15 sm:w-auto"
            >
              <span>Create or Enter Workspace</span>
            </button>
          </div>

          <p className="mt-4 text-xs text-slate-400">
            Instant workspace access by unique name — or sign in with Google &amp; Email.
          </p>
        </div>

        {/* Clean Hero Product Preview Strip */}
        <div className="mx-auto mt-12 max-w-3xl rounded-xl border border-white/15 bg-white p-4 text-left text-[#0B1736] shadow-xl sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E7F0] pb-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF4FF] px-3 py-1 text-xs font-semibold text-[#2A5BD7]">
                <Link2 className="h-3.5 w-3.5" />
                Short link
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-slate-500">
                <QrCode className="h-3.5 w-3.5" />
                QR Code
              </span>
            </div>
            <span className="text-xs font-medium text-slate-400">
              Instant custom aliases &amp; UTM tags
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex-1 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 font-mono text-xs text-slate-500 sm:text-sm">
              https://example.com/spring-campaign-launch?utm_source=social
            </div>
            <button
              type="button"
              onClick={() => setShowWorkspaceModal(true)}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[#EE6123] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#D95319]"
            >
              <span>Shorten link</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="bg-[#F4F6FA] px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-[#0B1736] sm:text-3xl">
              Everything you need to share, track, and optimize links
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 sm:text-base">
              Built for fast campaign launches with clean modular architecture and privacy-first
              telemetry.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-lg border border-[#DBE0EB] bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#EEF4FF] text-[#2A5BD7]">
                <Link2 className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#0B1736]">
                Custom Short Links &amp; Bulk Create
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Create branded custom aliases, set expiration dates, protect links with passwords,
                or batch-create links from CSV.
              </p>
            </div>

            <div className="rounded-lg border border-[#DBE0EB] bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#FFF3EC] text-[#EE6123]">
                <QrCode className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#0B1736]">Customizable QR Studio</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Generate high-resolution SVG and PNG QR codes with custom foreground and background
                colors for print and digital campaigns.
              </p>
            </div>

            <div className="rounded-lg border border-[#DBE0EB] bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#EEF4FF] text-[#2A5BD7]">
                <BarChart3 className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#0B1736]">Real-Time Click Analytics</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Monitor 1d, 7d, and 30d engagement curves alongside device, browser, OS, referrer,
                and country breakdowns.
              </p>
            </div>

            <div className="rounded-lg border border-[#DBE0EB] bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-amber-50 text-amber-600">
                <FolderKanban className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#0B1736]">Campaign &amp; UTM Presets</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Group links under campaigns with reusable{' '}
                <span className="font-mono text-xs">utm_source</span>,{' '}
                <span className="font-mono text-xs">utm_medium</span>, and{' '}
                <span className="font-mono text-xs">utm_campaign</span> defaults.
              </p>
            </div>

            <div className="rounded-lg border border-[#DBE0EB] bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-emerald-50 text-emerald-600">
                <Smartphone className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#0B1736]">Link-in-Bio Pages</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Publish mobile-ready <span className="font-mono text-xs">/bio/your-slug</span>{' '}
                landing pages with tracked buttons and custom themes.
              </p>
            </div>

            <div className="rounded-lg border border-[#DBE0EB] bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-slate-100 text-[#0B1736]">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#0B1736]">
                Unique Workspaces &amp; Privacy
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Enter any workspace by its unique name—or sign in with Google or Email—with
                HMAC-hashed visitor IPs and strict Firestore rules.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section id="security" className="border-t border-[#E2E7F0] bg-white px-4 py-14 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-6 rounded-xl bg-[#F4F1EA] px-6 py-10 sm:flex-row sm:px-10">
          <div className="max-w-xl">
            <h2 className="text-xl font-bold text-[#0B1736] sm:text-2xl">
              Ready to shorten your first link?
            </h2>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Create a unique workspace in seconds</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Remember: losing your workspace name means losing access to its data</span>
              </li>
            </ul>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/signup"
              className="rounded-md bg-[#2A5BD7] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1E46B3]"
            >
              Sign up Free
            </Link>
            <button
              type="button"
              onClick={() => setShowWorkspaceModal(true)}
              className="rounded-md border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-semibold text-[#0B1736] transition hover:bg-slate-50"
            >
              Enter Workspace
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
