'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BarChart3,
  Check,
  Copy,
  FolderKanban,
  Link2,
  Menu,
  QrCode,
  ShieldCheck,
  Smartphone,
  Star,
  X,
} from 'lucide-react';
import {
  HumanAvatar1,
  HumanAvatar2,
  HumanAvatar3,
  HumanAvatar4,
  HumanAvatar5,
  HumanAvatar6,
} from '@/frontend/components/HumanAvatarSvgs';
import {
  AnimatedLogoMascot,
  CreatingMascotLabel,
} from '@/frontend/components/AnimatedLogoMascot';
import { SiteFavicon } from '@/frontend/components/SiteFavicon';
import { subscribeAuthState } from '@/frontend/lib/firebase-auth';

function BrandLogoMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src="/logo.png"
      alt="LinkStudio"
      className={`${className} rounded-lg bg-white p-0.5 object-contain`}
    />
  );
}

const ACTIVITY_FEED = [
  {
    name: 'Mateo V.',
    action: 'shortened a campaign link for a',
    highlight: 'seed-stage launch',
    time: '2 min ago',
    Avatar: HumanAvatar6,
  },
  {
    name: 'Priya S.',
    action: 'generated a custom QR code for',
    highlight: 'ProductHunt debut',
    time: '5 min ago',
    Avatar: HumanAvatar2,
  },
  {
    name: 'Liam K.',
    action: 'launched a Link-in-Bio hub for',
    highlight: 'creator merch drop',
    time: '11 min ago',
    Avatar: HumanAvatar1,
  },
  {
    name: 'Elena R.',
    action: 'tracked 1,420 clicks on',
    highlight: 'Q4 UTM campaign',
    time: '18 min ago',
    Avatar: HumanAvatar4,
  },
] as const;

export function ModernLandingPage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [heroUrl, setHeroUrl] = useState('');
  const [heroResult, setHeroResult] = useState<string | null>(null);
  const [heroCopied, setHeroCopied] = useState(false);
  const [heroCreating, setHeroCreating] = useState(false);
  const [heroFocused, setHeroFocused] = useState(false);
  const [activityIdx, setActivityIdx] = useState(0);
  const [activityVisible, setActivityVisible] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActivityVisible(false);
      window.setTimeout(() => {
        setActivityIdx((prev) => (prev + 1) % ACTIVITY_FEED.length);
        setActivityVisible(true);
      }, 450);
    }, 3600);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const unsub = subscribeAuthState((user) => {
      if (user) {
        router.replace('/dashboard');
      } else {
        setCheckingAuth(false);
      }
    });
    return () => unsub();
  }, [router]);

  const handleHeroShorten = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = heroUrl.trim();
    if (!trimmed || heroCreating) return;
    setHeroCreating(true);
    setHeroResult(null);
    setHeroCopied(false);
    window.setTimeout(() => {
      const slug = Math.random().toString(36).slice(2, 8);
      setHeroResult(`https://lnk.st/${slug}`);
      setHeroCreating(false);
    }, 850);
  };

  const handleHeroCopy = () => {
    if (!heroResult) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(heroResult).catch(() => {});
    }
    setHeroCopied(true);
    window.setTimeout(() => setHeroCopied(false), 1800);
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#05070D]">
        <BrandLogoMark className="h-10 w-10 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[#05070D] text-white selection:bg-[#5B8DEF]/30">
      {/* Shared Cosmic Canvas for Blended Header + Hero */}
      <div className="relative overflow-hidden">
        {/* Subtle Starfield Dots spanning Header & Hero */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              'radial-gradient(1px 1px at 18% 18%, rgba(255,255,255,0.6), transparent), radial-gradient(1px 1px at 76% 14%, rgba(255,255,255,0.5), transparent), radial-gradient(1px 1px at 42% 54%, rgba(255,255,255,0.4), transparent), radial-gradient(1.5px 1.5px at 88% 44%, rgba(91,141,239,0.6), transparent), radial-gradient(1px 1px at 12% 72%, rgba(255,255,255,0.45), transparent), radial-gradient(1px 1px at 64% 78%, rgba(255,255,255,0.35), transparent)',
          }}
        />

        {/* Top Header (Blended, Non-Sticky) */}
        <header className="relative z-40 bg-transparent">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2.5 text-white">
              <AnimatedLogoMascot
                className="h-8 w-8"
                state={heroCreating ? 'creating' : heroResult ? 'happy' : 'idle'}
                lookAt={heroFocused ? 'down' : undefined}
              />
              <span className="text-lg font-bold tracking-tight">LinkStudio</span>
            </Link>
            <nav className="hidden items-center gap-6 text-xs font-medium text-neutral-400 md:flex">
              <a href="#how-it-works" className="transition hover:text-white">
                How it works
              </a>
              <a href="#proof" className="transition hover:text-white">
                Analytics
              </a>
              <a href="#privacy" className="transition hover:text-white">
                Privacy
              </a>
              <a href="#campaigns" className="transition hover:text-white">
                Campaigns
              </a>
            </nav>
          </div>

          {/* Desktop Actions */}
          <div className="hidden items-center gap-3 sm:flex">
            <Link
              href="/signup"
              className="hidden text-xs font-medium text-neutral-400 transition hover:text-white md:inline-block"
            >
              Need campaigns? Try Studio
            </Link>
            <Link
              href="/login"
              className="rounded-md border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/10"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-md bg-white px-3.5 py-1.5 text-xs font-semibold text-[#05070D] transition hover:bg-neutral-200"
            >
              Shorten a link
            </Link>
          </div>

          {/* Mobile Compact Pill + Hamburger */}
          <div className="flex items-center gap-2 sm:hidden">
            <div className="flex items-center rounded-lg border border-white/15 bg-white/[0.04] p-0.5 text-[11px] font-semibold">
              <Link
                href="/signup"
                className="rounded-md bg-white px-2.5 py-1 text-[#05070D] transition"
              >
                Get started
              </Link>
              <Link
                href="/login"
                className="px-2.5 py-1 text-neutral-300 transition hover:text-white"
              >
                Sign in
              </Link>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] text-neutral-200 transition hover:bg-white/10"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-white/[0.06] bg-[#05070D]/95 px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-3 text-sm font-medium text-neutral-300">
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-md px-2 py-1.5 transition hover:bg-white/[0.05] hover:text-white"
              >
                How it works
              </a>
              <a
                href="#proof"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-md px-2 py-1.5 transition hover:bg-white/[0.05] hover:text-white"
              >
                Analytics
              </a>
              <a
                href="#privacy"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-md px-2 py-1.5 transition hover:bg-white/[0.05] hover:text-white"
              >
                Privacy
              </a>
              <a
                href="#campaigns"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-md px-2 py-1.5 transition hover:bg-white/[0.05] hover:text-white"
              >
                Campaigns
              </a>
            </nav>
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/[0.06] pt-4">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg border border-white/15 bg-white/[0.04] py-2 text-center text-xs font-semibold text-white"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg bg-white py-2 text-center text-xs font-semibold text-[#05070D]"
              >
                Shorten a link
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Cosmic Horizon Hero */}
      <section className="relative px-4 pb-20 pt-10 sm:px-6 sm:pb-28 sm:pt-14">
        {/* Soft Atmospheric Bottom Gradient Glow (No Hard Line) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-80"
          style={{
            background:
              'radial-gradient(ellipse 75% 85% at 50% 108%, rgba(91, 141, 239, 0.32) 0%, rgba(30, 58, 138, 0.18) 38%, rgba(5, 7, 13, 0) 74%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#05070D] to-transparent"
        />

        <div className="relative z-10 mx-auto max-w-2xl text-center">
          {/* Top Pill */}
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1 text-xs text-neutral-300 transition hover:border-white/25 hover:bg-white/[0.08]"
          >
            <span className="font-semibold text-[#5B8DEF]">New</span>
            <span>Privacy-safe Link &amp; QR Studio is live &rarr;</span>
          </Link>

          {/* Headline */}
          <h1 className="mt-6 text-[2rem] font-semibold leading-[1.12] tracking-[-0.035em] text-white sm:mt-7 sm:text-6xl sm:leading-[1.06]">
            Long links are dead.
            <br />
            <span className="bg-gradient-to-r from-[#8CB4FF] via-[#5B8DEF] to-[#A5B4FC] bg-clip-text text-transparent">
              Shorten smart.
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-lg text-sm font-normal leading-relaxed tracking-[-0.01em] text-neutral-300/90 sm:text-base">
            LinkStudio turns bloated URLs into branded short links, custom QR codes, and real-time
            click analytics—without storing raw visitor IPs.
          </p>

          {/* Single-Box Input Bar */}
          <div className="mx-auto mt-8 max-w-lg text-left">
            <label htmlFor="modern-hero-url" className="block text-xs font-semibold text-neutral-300">
              Your destination URL
            </label>
            <form
              onSubmit={handleHeroShorten}
              className="mt-2 flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] p-1.5 transition focus-within:border-[#5B8DEF]/70"
            >
              <div className="flex flex-1 items-center gap-2.5 pl-2.5">
                {heroUrl.trim() ? (
                  <SiteFavicon url={heroUrl} className="h-4 w-4" />
                ) : (
                  <Link2 className="h-4 w-4 shrink-0 text-neutral-500" />
                )}
                <input
                  id="modern-hero-url"
                  type="text"
                  inputMode="url"
                  value={heroUrl}
                  onChange={(e) => setHeroUrl(e.target.value)}
                  onFocus={() => setHeroFocused(true)}
                  onBlur={() => setHeroFocused(false)}
                  placeholder="flejet.in/my-long-url"
                  required
                  className="w-full bg-transparent py-2 text-sm text-white placeholder-neutral-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={heroCreating}
                aria-label="Shorten link"
                className="inline-flex h-10 min-w-[2.5rem] shrink-0 items-center justify-center rounded-lg bg-white px-2.5 text-xs font-semibold text-[#05070D] transition hover:bg-neutral-200 disabled:opacity-90 sm:h-auto sm:w-auto sm:px-4 sm:py-2.5 sm:text-sm"
              >
                {heroCreating ? (
                  <>
                    <span className="hidden sm:inline-flex">
                      <CreatingMascotLabel label="Creating" />
                    </span>
                    <AnimatedLogoMascot
                      state="creating"
                      className="h-5 w-5 sm:hidden"
                      badge={false}
                    />
                  </>
                ) : (
                  <>
                    <span className="hidden sm:inline">Shorten link</span>
                    <ArrowRight className="h-4 w-4 sm:hidden" />
                  </>
                )}
              </button>
            </form>
            <p className="mt-2 text-[11px] text-neutral-500">Free to join.</p>

            {heroResult && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5">
                <span className="truncate font-mono text-xs font-semibold text-[#5B8DEF]">
                  {heroResult}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleHeroCopy}
                    className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-white hover:bg-white/10"
                  >
                    {heroCopied ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy
                      </>
                    )}
                  </button>
                  <Link
                    href="/signup"
                    className="rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-[#05070D] hover:bg-neutral-200"
                  >
                    Save &rarr;
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Overlapping Human SVG Avatars + Social Proof */}
          <div className="mt-10 flex flex-col items-center gap-2.5">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <div className="flex -space-x-2.5">
                <HumanAvatar1 className="h-8 w-8 ring-2 ring-[#05070D]" />
                <HumanAvatar2 className="h-8 w-8 ring-2 ring-[#05070D]" />
                <HumanAvatar3 className="h-8 w-8 ring-2 ring-[#05070D]" />
                <HumanAvatar4 className="h-8 w-8 ring-2 ring-[#05070D]" />
                <HumanAvatar5 className="h-8 w-8 ring-2 ring-[#05070D]" />
              </div>
              <span className="text-sm font-semibold text-white">
                67,093 links tracked on LinkStudio
              </span>
            </div>

            <p className="text-xs text-neutral-400">
              Including teams from{' '}
              <span className="font-semibold text-white">Google</span>,{' '}
              <span className="font-semibold text-white">Apple</span>,{' '}
              <span className="font-semibold text-white">OpenAI</span>,{' '}
              <span className="font-semibold text-white">Anthropic</span> and{' '}
              <span className="font-semibold text-white">Uber</span>.
            </p>

            <div className="mt-1 flex items-center gap-4 text-xs text-neutral-400">
              <span className="inline-flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-emerald-400 text-emerald-400" />
                <strong className="text-white">4.8</strong> Trustpilot
              </span>
              <span className="inline-flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-white text-white" />
                <strong className="text-white">4.7</strong> G2
              </span>
            </div>
          </div>
        </div>

        {/* Animated Floating Live-Activity Card (White Card with Glow Fade) */}
        {(() => {
          const item = ACTIVITY_FEED[activityIdx];
          const ActiveAvatar = item.Avatar;
          return (
            <div
              className={`relative z-10 mx-auto mt-8 max-w-xs rounded-xl bg-white p-3.5 text-[#0B1736] shadow-[0_14px_45px_rgba(91,141,239,0.24),0_6px_22px_rgba(0,0,0,0.45)] transition-all duration-500 ease-out md:absolute md:bottom-16 md:left-8 md:mt-0 ${
                activityVisible
                  ? 'translate-y-0 scale-100 opacity-100 blur-0'
                  : 'translate-y-2 scale-[0.97] opacity-0 blur-[2px]'
              }`}
            >
              <div className="flex items-center gap-3">
                <ActiveAvatar className="h-9 w-9 shrink-0 ring-1 ring-slate-200" />
                <div className="min-w-0 text-left">
                  <p className="text-xs leading-snug text-slate-600">
                    <strong className="font-semibold text-[#0B1736]">{item.name}</strong>{' '}
                    {item.action}{' '}
                    <span className="font-semibold text-[#0B1736]">{item.highlight}</span>
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {item.time}
                  </p>
                </div>
              </div>
            </div>
          );
        })()}
      </section>
      </div>

      {/* Minimal Feature Overview */}
      <section
        id="how-it-works"
        className="bg-[#05070D] px-4 py-16 sm:px-6 sm:py-24"
      >
        <div className="mx-auto max-w-5xl">
          <div className="max-w-xl">
            <p className="text-xs font-medium uppercase tracking-widest text-[#8CB4FF]">
              Built for clarity
            </p>
            <h2 className="mt-2.5 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Shorten, share, and measure — without the clutter.
            </h2>
          </div>

          {/* Minimalist 4-Item Hairline Grid */}
          <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-10 border-t border-white/[0.06] pt-10 sm:grid-cols-2 lg:grid-cols-4">
            <div id="proof" className="space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Link2 className="h-4 w-4 text-[#8CB4FF]" />
                <span>Custom Short Links</span>
              </div>
              <p className="text-xs leading-relaxed text-neutral-400">
                Branded aliases, expiry dates, and password protection in one clean link.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <QrCode className="h-4 w-4 text-[#8CB4FF]" />
                <span>QR Studio</span>
              </div>
              <p className="text-xs leading-relaxed text-neutral-400">
                Instant, customizable SVG &amp; PNG QR codes generated for every URL.
              </p>
            </div>

            <div id="campaigns" className="space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <FolderKanban className="h-4 w-4 text-[#8CB4FF]" />
                <span>Bio &amp; Campaigns</span>
              </div>
              <p className="text-xs leading-relaxed text-neutral-400">
                Reusable UTM presets and fast, mobile-first <span className="font-mono text-neutral-300">/bio</span> pages.
              </p>
            </div>

            <div id="privacy" className="space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span>Zero Raw IPs</span>
              </div>
              <p className="text-xs leading-relaxed text-neutral-400">
                Privacy-safe telemetry hashes IPs with HMAC-SHA256 before storage.
              </p>
            </div>
          </div>

          {/* Minimal 2-Column Highlight Strip */}
          <div className="mt-12 grid grid-cols-1 gap-8 border-t border-white/[0.06] pt-10 md:grid-cols-2">
            <div className="flex items-start justify-between gap-6">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#8CB4FF]">
                  <BarChart3 className="h-3.5 w-3.5" />
                  <span>Analytics</span>
                </div>
                <h3 className="mt-1.5 text-base font-semibold text-white">
                  Per-link sparklines &amp; breakdowns
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-neutral-400">
                  Track 1d, 7d, and 30d clicks, referrers, and devices at a glance.
                </p>
              </div>
              <svg
                viewBox="0 0 88 32"
                className="mt-1 h-8 w-20 shrink-0 text-[#5B8DEF]"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M2 26C12 24 18 14 28 16C38 18 44 8 54 10C64 12 72 4 86 2"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <div className="flex items-start justify-between gap-6">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Link-in-Bio</span>
                </div>
                <h3 className="mt-1.5 text-base font-semibold text-white">
                  Mobile-first Bio pages
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-neutral-400">
                  One lightweight <span className="font-mono text-neutral-300">/bio/slug</span> hub
                  for all your social &amp; launch links.
                </p>
              </div>
              <span className="mt-1 shrink-0 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-neutral-300">
                /bio/studio
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Reflective Horizon Footer (Matching Clave Reference) */}
      <footer className="relative overflow-hidden border-t border-white/[0.08] bg-[#05070D] pt-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          {/* Top Footer Row */}
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3 text-xs text-neutral-400">
              <span className="flex items-center gap-1.5 font-semibold text-white">
                <BrandLogoMark className="h-5 w-5" />
                LinkStudio
              </span>
              <span>
                Made with <span className="text-rose-500">&#10084;</span> for fast links
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs text-neutral-400">
              <Link href="/terms" className="transition hover:text-white">
                Legal center
              </Link>
              <Link href="/terms" className="transition hover:text-white">
                Terms of Use
              </Link>
              <Link href="/privacy" className="transition hover:text-white">
                Privacy Policy
              </Link>
              <Link href="/privacy" className="transition hover:text-white">
                Cookie Settings
              </Link>
            </div>
          </div>

          {/* Copyright & Socials Row */}
          <div className="mt-6 flex flex-col justify-between gap-3 border-t border-white/[0.06] pt-6 text-xs text-neutral-500 sm:flex-row sm:items-center">
            <p>&copy; 2026 LinkStudio Inc. Privacy-safe URL &amp; campaign telemetry.</p>
            <div className="flex items-center gap-3">
              <a
                href="#how-it-works"
                aria-label="LinkedIn"
                className="flex h-7 w-7 items-center justify-center rounded border border-white/10 text-neutral-400 transition hover:border-white/25 hover:text-white"
              >
                <span className="text-[11px] font-bold">in</span>
              </a>
              <a
                href="#how-it-works"
                aria-label="X"
                className="flex h-7 w-7 items-center justify-center rounded border border-white/10 text-neutral-400 transition hover:border-white/25 hover:text-white"
              >
                <span className="text-[11px] font-bold">&#120143;</span>
              </a>
            </div>
          </div>
        </div>

        {/* Giant Centered Brand Mark + Reflective Horizon */}
        <div className="relative mt-16 flex flex-col items-center justify-end pb-14 pt-12">
          {/* Horizon Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 h-36 -translate-y-1/2 bg-[radial-gradient(ellipse_at_center,rgba(91,141,239,0.28)_0%,rgba(5,7,13,0)_68%)]"
          />

          {/* Main Giant Wordmark */}
          <div className="relative z-10 flex items-center gap-2.5 text-neutral-200 sm:gap-5">
            <BrandLogoMark className="h-10 w-10 sm:h-24 sm:w-24 sm:p-1.5" />
            <span className="text-4xl font-bold tracking-tight sm:text-8xl">LinkStudio</span>
          </div>

          {/* Crisp Horizon Line */}
          <div className="relative z-10 mt-1 h-px w-full bg-gradient-to-r from-transparent via-white/40 to-transparent" />

          {/* Mirror Reflection */}
          <div
            aria-hidden="true"
            className="pointer-events-none relative z-0 flex select-none items-center gap-2.5 text-neutral-400/35 sm:gap-5"
            style={{
              transform: 'scaleY(-1)',
              maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, transparent 75%)',
              WebkitMaskImage:
                'linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, transparent 75%)',
            }}
          >
            <BrandLogoMark className="h-10 w-10 sm:h-24 sm:w-24 sm:p-1.5" />
            <span className="text-4xl font-bold tracking-tight sm:text-8xl">LinkStudio</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
