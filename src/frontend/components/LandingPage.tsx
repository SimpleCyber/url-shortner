'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Anchor,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Copy,
  Crosshair,
  HeartPulse,
  HelpCircle,
  Link2,
  QrCode,
  ShieldCheck,
  Swords,
} from 'lucide-react';
import { BitlyWordmark } from '@/frontend/components/BitlyIllustration';
import {
  ChopperSvg,
  NavigatorSvg,
  PirateCaptainSvg,
  SeaVillainSvg,
  ShadowAdmiralVillainSvg,
  ShipwrightSvg,
  SunnyShipSvg,
  SwordsmanSvg,
  UsoppSvg,
} from '@/frontend/components/AnimeCharacters';
import { CustomerLogosStrip } from '@/frontend/components/LandingInteractiveDemo';
import { ThemeToggle } from '@/frontend/components/ThemeToggle';
import { subscribeAuthState } from '@/frontend/lib/firebase-auth';

export function LandingPage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [heroUrl, setHeroUrl] = useState('');
  const [heroResult, setHeroResult] = useState<string | null>(null);
  const [heroCopied, setHeroCopied] = useState(false);

  const handleHeroShorten = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = heroUrl.trim();
    if (!trimmed) return;
    const slug = Math.random().toString(36).slice(2, 8);
    setHeroResult(`https://lnk.st/${slug}`);
    setHeroCopied(false);
  };

  const handleHeroCopy = () => {
    if (!heroResult) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(heroResult).catch(() => {});
    }
    setHeroCopied(true);
    window.setTimeout(() => setHeroCopied(false), 1800);
  };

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

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#FBF7EE]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Loading" className="h-10 w-10 animate-pulse object-contain" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF7EE] text-[#111111]">
      {/* Sticky Editorial Top Bar */}
      <header className="sticky top-0 z-40 border-b-2 border-[#111111] bg-[#FBF7EE]/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Link href="/" aria-label="LinkStudio Home">
              <BitlyWordmark />
            </Link>
            <nav className="hidden items-center gap-6 text-xs font-extrabold uppercase tracking-wider text-neutral-700 md:flex">
              <a href="#sunny" className="transition hover:text-[#111111]">
                Sunny Ship
              </a>
              <a href="#battles" className="transition hover:text-[#111111]">
                Villain Fights
              </a>
              <a href="#clinic" className="transition hover:text-[#111111]">
                Sniper Lab
              </a>
              <a href="#faq" className="transition hover:text-[#111111]">
                FAQ
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              href="/login"
              className="px-3 py-1.5 text-sm font-bold text-[#111111] underline-offset-4 hover:underline"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#FACC15] px-4 py-1.5 text-sm font-black text-[#111111] shadow-[3px_3px_0px_#111111] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none"
            >
              <span>Set Sail</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Part 1: First-Principles Hero (Original Crisp Sizing) */}
      <section className="border-b-2 border-[#111111] bg-[#FBF7EE] px-4 pt-14 sm:px-6 sm:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#111111] bg-[#FACC15] px-3.5 py-1 text-xs font-black uppercase tracking-wider text-[#111111]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Grand Line Link &amp; QR Studio · Zero Raw IPs
          </span>

          <h1 className="mt-6 text-4xl font-black tracking-tight text-[#111111] sm:text-6xl sm:leading-[1.06]">
            Long links, cut short.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base font-medium leading-relaxed text-neutral-700 sm:text-lg">
            Slice bloated URLs into treasure-worthy short links, forge Log-Pose QR codes, and
            command your UTM fleet—with zero raw visitor IPs stored.
          </p>

          {/* Instant Interactive Shortener Bar */}
          <form
            onSubmit={handleHeroShorten}
            className="mx-auto mt-8 flex max-w-xl flex-col gap-2 rounded-xl border-2 border-[#111111] bg-white p-2 shadow-[5px_5px_0px_#111111] sm:flex-row sm:items-center"
          >
            <div className="flex flex-1 items-center gap-2.5 px-2.5">
              <Link2 className="h-4 w-4 shrink-0 text-neutral-400" />
              <input
                type="text"
                inputMode="url"
                value={heroUrl}
                onChange={(e) => setHeroUrl(e.target.value)}
                placeholder="Paste a long URL (e.g. flejet.in)..."
                required
                className="w-full bg-transparent py-2 text-sm font-medium text-[#111111] placeholder-neutral-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border-2 border-[#111111] bg-[#FACC15] px-5 py-2.5 text-sm font-black text-[#111111] transition hover:bg-[#FDE047]"
            >
              <span>Shorten</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {heroResult && (
            <div className="mx-auto mt-4 flex max-w-xl flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-[#111111] bg-white px-4 py-2.5 text-left shadow-[3px_3px_0px_#111111]">
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                  Instant Preview
                </p>
                <p className="truncate font-mono text-sm font-black text-[#111111]">{heroResult}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleHeroCopy}
                  className="inline-flex items-center gap-1 rounded-md border border-[#111111] bg-neutral-50 px-3 py-1.5 text-xs font-bold text-[#111111] hover:bg-neutral-100"
                >
                  {heroCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
                <Link
                  href="/signup"
                  className="rounded-md bg-[#111111] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#262626]"
                >
                  Save &amp; Track &rarr;
                </Link>
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs font-bold text-neutral-500">
            <Link href="/signup" className="text-[#111111] underline underline-offset-4">
              Create free account
            </Link>
            <span>·</span>
            <a href="#battles" className="hover:text-[#111111]">
              See the Crew in action &darr;
            </a>
          </div>
        </div>

        {/* Crew Ensemble Resting Cleanly on Hero Baseline */}
        <div className="mx-auto mt-10 flex max-w-4xl items-end justify-center gap-2 overflow-hidden px-2 sm:gap-6">
          <SwordsmanSvg className="h-20 w-20 shrink-0 translate-y-2 sm:h-28 sm:w-28" />
          <NavigatorSvg className="h-20 w-20 shrink-0 translate-y-2 sm:h-28 sm:w-28" />
          <PirateCaptainSvg className="h-24 w-24 shrink-0 translate-y-2 sm:h-36 sm:w-36" />
          <ShipwrightSvg className="h-20 w-20 shrink-0 translate-y-2 sm:h-28 sm:w-28" />
          <SeaVillainSvg className="hidden h-24 w-24 shrink-0 translate-y-2 sm:block sm:h-32 sm:w-32" />
        </div>
      </section>

      {/* Part 2: Allied Crews Strip */}
      <section className="border-b-2 border-[#111111] bg-white">
        <CustomerLogosStrip />
      </section>

      {/* Part 3: Thousand Sunny Ship Section */}
      <section id="sunny" className="border-b-2 border-[#111111] bg-[#E0F2FE] px-4 py-14 sm:px-6 sm:py-20">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="rounded-xl border-[3px] border-[#111111] bg-white p-4 shadow-[6px_6px_0px_#111111]">
            <SunnyShipSvg className="h-56 w-full sm:h-64" />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#111111] pt-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#111111]">
                <Anchor className="h-4 w-4 text-[#EF4444]" />
                Thousand Sunny Link Engine
              </span>
              <span className="rounded bg-[#FACC15] px-2.5 py-0.5 font-mono text-[11px] font-black text-[#111111]">
                COUP DE BURST SPEED
              </span>
            </div>
          </div>

          <div>
            <span className="inline-block rounded-full border-2 border-[#111111] bg-white px-3 py-1 text-xs font-black uppercase tracking-wider text-[#0369A1]">
              All Hands on Deck
            </span>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-[#111111] sm:text-4xl">
              Sail Faster Than Any Bloated Redirect.
            </h2>
            <p className="mt-3 text-base font-medium leading-relaxed text-neutral-700">
              Built on Next.js &amp; Firebase, your crew launches custom short links, bulk CSV
              batches, Link-in-Bio hubs, and customizable QR codes in one unified ship.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border-2 border-[#111111] bg-white p-3.5 shadow-[3px_3px_0px_#111111]">
                <p className="flex items-center gap-1.5 text-sm font-black text-[#111111]">
                  <QrCode className="h-4 w-4 text-[#EF4444]" />
                  Log-Pose QR Studio
                </p>
                <p className="mt-1 text-xs font-medium text-neutral-600">
                  Custom-colored SVG &amp; PNG codes ready for print and merch.
                </p>
              </div>
              <div className="rounded-lg border-2 border-[#111111] bg-white p-3.5 shadow-[3px_3px_0px_#111111]">
                <p className="flex items-center gap-1.5 text-sm font-black text-[#111111]">
                  <BarChart3 className="h-4 w-4 text-[#0284C7]" />
                  Haki Click Radar
                </p>
                <p className="mt-1 text-xs font-medium text-neutral-600">
                  Track 1d, 7d, 30d clicks, referrers, devices, and UTMs live.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Part 4: Grand Line Villain Fights */}
      <section id="battles" className="border-b-2 border-[#111111] bg-[#F7EED7] px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#111111] bg-[#EF4444] px-3.5 py-1 text-xs font-black uppercase tracking-wider text-white">
              <Swords className="h-3.5 w-3.5" />
              Grand Line Boss Fights
            </span>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-[#111111] sm:text-4xl">
              Watch the Crew Defeat Every URL Villain
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Fight 1: Captain vs 404 Sea Lord */}
            <article className="flex flex-col justify-between rounded-xl border-[3px] border-[#111111] bg-white p-5 shadow-[5px_5px_0px_#111111]">
              <div>
                <div className="flex items-center justify-between border-b-2 border-[#111111] pb-2">
                  <span className="font-mono text-xs font-black uppercase text-[#B91C1C]">
                    Battle 01
                  </span>
                  <span className="rounded bg-[#FACC15] px-2 py-0.5 text-[10px] font-black uppercase">
                    KO! 302 Redirect
                  </span>
                </div>
                <div className="my-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-lg border-2 border-[#111111] bg-[#FEFCE8] p-3">
                  <PirateCaptainSvg className="mx-auto h-24 w-24" />
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#111111] bg-[#EF4444] text-white">
                    <Swords className="h-4 w-4" />
                  </span>
                  <SeaVillainSvg className="mx-auto h-24 w-24" />
                </div>
                <h3 className="text-lg font-black text-[#111111]">
                  Captain vs. 404 Sea Lord
                </h3>
                <p className="mt-1.5 text-sm font-medium text-neutral-700">
                  No dead links or slow redirects survive! Set expiration dates and scrypt
                  passwords to guard every treasure link.
                </p>
              </div>
              <div className="mt-4 rounded border border-[#111111] bg-neutral-50 px-3 py-1.5 font-mono text-xs font-bold text-[#111111]">
                lnk.st/grandline &rarr; 100% Uptime
              </div>
            </article>

            {/* Fight 2: Swordsman vs Shadow Admiral */}
            <article className="flex flex-col justify-between rounded-xl border-[3px] border-[#111111] bg-white p-5 shadow-[5px_5px_0px_#111111]">
              <div>
                <div className="flex items-center justify-between border-b-2 border-[#111111] pb-2">
                  <span className="font-mono text-xs font-black uppercase text-[#7C3AED]">
                    Battle 02
                  </span>
                  <span className="rounded bg-[#111111] px-2 py-0.5 text-[10px] font-black uppercase text-white">
                    Three-Sword Slash
                  </span>
                </div>
                <div className="my-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-lg border-2 border-[#111111] bg-[#F5F3FF] p-3">
                  <SwordsmanSvg className="mx-auto h-24 w-24" />
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#111111] bg-[#FACC15] text-[#111111]">
                    <Swords className="h-4 w-4" />
                  </span>
                  <ShadowAdmiralVillainSvg className="mx-auto h-24 w-24" />
                </div>
                <h3 className="text-lg font-black text-[#111111]">
                  Swordsman vs. Bloat-URL Admiral
                </h3>
                <p className="mt-1.5 text-sm font-medium text-neutral-700">
                  Three-blade precision slices 200-character UTM monsters into clean 7-character
                  aliases or bulk CSV batches.
                </p>
              </div>
              <div className="mt-4 rounded border border-[#111111] bg-neutral-50 px-3 py-1.5 font-mono text-xs font-bold text-[#111111]">
                ?utm_source=... &rarr; /r/promo
              </div>
            </article>

            {/* Fight 3: Navigator & Shipwright */}
            <article className="flex flex-col justify-between rounded-xl border-[3px] border-[#111111] bg-white p-5 shadow-[5px_5px_0px_#111111]">
              <div>
                <div className="flex items-center justify-between border-b-2 border-[#111111] pb-2">
                  <span className="font-mono text-xs font-black uppercase text-[#059669]">
                    Defense 03
                  </span>
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-black uppercase text-emerald-900">
                    Sea-Prism Shield
                  </span>
                </div>
                <div className="my-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-lg border-2 border-[#111111] bg-[#ECFDF5] p-3">
                  <NavigatorSvg className="mx-auto h-24 w-24" />
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#111111] bg-[#10B981] text-white">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <ShipwrightSvg className="mx-auto h-24 w-24" />
                </div>
                <h3 className="text-lg font-black text-[#111111]">
                  Navigator &amp; Shipwright Defense
                </h3>
                <p className="mt-1.5 text-sm font-medium text-neutral-700">
                  Every click is charted with Log-Pose analytics &amp; Link-in-Bio tracking while
                  HMAC-salted hashing keeps raw IPs zero-exposed.
                </p>
              </div>
              <div className="mt-4 rounded border border-[#111111] bg-neutral-50 px-3 py-1.5 font-mono text-xs font-bold text-[#111111]">
                Raw IP Stored: 0 Bytes
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Part 5: Chopper & Usopp's Link Clinic & Sniper Lab */}
      <section id="clinic" className="border-b-2 border-[#111111] bg-white px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#111111] bg-[#FCE7F3] px-3 py-1 text-xs font-black uppercase tracking-wider text-[#BE185D]">
                Crew Specialists
              </span>
              <h2 className="mt-3 text-3xl font-black tracking-tight text-[#111111] sm:text-4xl">
                Chopper&apos;s Link Clinic &amp; Usopp&apos;s Sniper Lab
              </h2>
            </div>
            <p className="max-w-md text-sm font-medium text-neutral-600">
              Whether you&apos;re healing broken campaign URLs or sniping 50 links at once from a
              CSV, the crew has your back.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Chopper Card */}
            <div className="flex flex-col gap-5 rounded-xl border-2 border-[#111111] bg-[#FDF2F8] p-6 shadow-[5px_5px_0px_#111111] sm:flex-row sm:items-center">
              <div className="shrink-0 rounded-xl border-2 border-[#111111] bg-white p-2">
                <ChopperSvg className="h-24 w-24" />
              </div>
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#BE185D]">
                  <HeartPulse className="h-4 w-4" />
                  Link Health &amp; Expiry Doctor
                </p>
                <h3 className="mt-1 text-lg font-black text-[#111111]">
                  Auto-Expire &amp; Password Guards
                </h3>
                <p className="mt-1.5 text-sm font-medium text-neutral-700">
                  Set exact expiration timestamps (returns clean 410 Gone) and protect private
                  drops with scrypt password gates.
                </p>
              </div>
            </div>

            {/* Usopp Card */}
            <div className="flex flex-col gap-5 rounded-xl border-2 border-[#111111] bg-[#FFF7ED] p-6 shadow-[5px_5px_0px_#111111] sm:flex-row sm:items-center">
              <div className="shrink-0 rounded-xl border-2 border-[#111111] bg-white p-2">
                <UsoppSvg className="h-24 w-24" />
              </div>
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#C2410C]">
                  <Crosshair className="h-4 w-4" />
                  8,000-Link Bulk Sniper
                </p>
                <h3 className="mt-1 text-lg font-black text-[#111111]">
                  Bulk CSV &amp; UTM Precision
                </h3>
                <p className="mt-1.5 text-sm font-medium text-neutral-700">
                  Paste dozens of URLs with custom aliases and titles in one shot, and attach
                  reusable UTM campaign presets automatically.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Part 6: 3-Step Grand Line Voyage */}
      <section className="border-b-2 border-[#111111] bg-[#FBF7EE] px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-black tracking-tight text-[#111111] sm:text-4xl">
              How Your Crew Sets Sail in 3 Steps
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111]">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-md border-2 border-[#111111] bg-[#FACC15] font-mono text-sm font-black">
                01
              </span>
              <h3 className="mt-4 text-lg font-black text-[#111111]">Sign In &amp; Paste</h3>
              <p className="mt-1.5 text-sm font-medium text-neutral-600">
                Log in with Google or Email and drop your long URL straight into the guided
                first-link studio.
              </p>
            </div>
            <div className="rounded-xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111]">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-md border-2 border-[#111111] bg-[#38BDF8] font-mono text-sm font-black">
                02
              </span>
              <h3 className="mt-4 text-lg font-black text-[#111111]">Customize &amp; Forge QR</h3>
              <p className="mt-1.5 text-sm font-medium text-neutral-600">
                Pick a custom back-half alias, attach UTM campaign tags, and generate matching SVG
                or PNG QR codes.
              </p>
            </div>
            <div className="rounded-xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111]">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-md border-2 border-[#111111] bg-[#34D399] font-mono text-sm font-black">
                03
              </span>
              <h3 className="mt-4 text-lg font-black text-[#111111]">Track Every Click</h3>
              <p className="mt-1.5 text-sm font-medium text-neutral-600">
                Monitor 1d, 7d, and 30d engagement curves alongside device, browser, referrer, and
                country breakdowns.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Part 7: Grand Line Stats Strip */}
      <section className="border-b-2 border-[#111111] bg-white px-4 py-12 sm:px-6">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-5 text-center md:grid-cols-4">
          <div className="rounded-lg border-2 border-[#111111] bg-[#FEFCE8] p-4 shadow-[3px_3px_0px_#111111]">
            <p className="text-2xl font-black tabular-nums text-[#111111] sm:text-3xl">10M+</p>
            <p className="mt-1 text-xs font-extrabold uppercase tracking-wider text-neutral-600">
              Links Ready to Slice
            </p>
          </div>
          <div className="rounded-lg border-2 border-[#111111] bg-[#E0F2FE] p-4 shadow-[3px_3px_0px_#111111]">
            <p className="text-2xl font-black tabular-nums text-[#111111] sm:text-3xl">&lt;25ms</p>
            <p className="mt-1 text-xs font-extrabold uppercase tracking-wider text-neutral-600">
              Coup de Burst Redirects
            </p>
          </div>
          <div className="rounded-lg border-2 border-[#111111] bg-[#ECFDF5] p-4 shadow-[3px_3px_0px_#111111]">
            <p className="text-2xl font-black tabular-nums text-[#111111] sm:text-3xl">0 Bytes</p>
            <p className="mt-1 text-xs font-extrabold uppercase tracking-wider text-neutral-600">
              Raw Visitor IPs Stored
            </p>
          </div>
          <div className="rounded-lg border-2 border-[#111111] bg-[#FEF2F2] p-4 shadow-[3px_3px_0px_#111111]">
            <p className="text-2xl font-black tabular-nums text-[#111111] sm:text-3xl">100%</p>
            <p className="mt-1 text-xs font-extrabold uppercase tracking-wider text-neutral-600">
              Free Crew Launch
            </p>
          </div>
        </div>
      </section>

      {/* Part 8: Grand Line FAQ */}
      <section id="faq" className="border-b-2 border-[#111111] bg-[#F7EED7] px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 flex items-center gap-2">
            <HelpCircle className="h-6 w-6 text-[#111111]" />
            <h2 className="text-2xl font-black tracking-tight text-[#111111] sm:text-3xl">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="rounded-lg border-2 border-[#111111] bg-white p-5 shadow-[3px_3px_0px_#111111]">
              <h3 className="text-base font-black text-[#111111]">
                Are visitor IP addresses ever stored?
              </h3>
              <p className="mt-1.5 text-sm font-medium text-neutral-700">
                Never. Every click hashes the IP with a server-side HMAC-SHA256 salt for unique
                counting and discards the raw IP immediately.
              </p>
            </div>
            <div className="rounded-lg border-2 border-[#111111] bg-white p-5 shadow-[3px_3px_0px_#111111]">
              <h3 className="text-base font-black text-[#111111]">
                Can I create custom aliases and password-protected links?
              </h3>
              <p className="mt-1.5 text-sm font-medium text-neutral-700">
                Yes! Pick any available lowercase alias, set an optional expiration timestamp, and
                lock links with scrypt-hashed passwords.
              </p>
            </div>
            <div className="rounded-lg border-2 border-[#111111] bg-white p-5 shadow-[3px_3px_0px_#111111]">
              <h3 className="text-base font-black text-[#111111]">
                Does it include QR codes and Link-in-Bio pages?
              </h3>
              <p className="mt-1.5 text-sm font-medium text-neutral-700">
                Yes—every link can generate a custom-colored SVG/PNG QR code, and you can publish
                mobile-ready <span className="font-mono text-xs">/bio/your-slug</span> hubs.
              </p>
            </div>
            <div className="rounded-lg border-2 border-[#111111] bg-white p-5 shadow-[3px_3px_0px_#111111]">
              <h3 className="text-base font-black text-[#111111]">
                How do I get started?
              </h3>
              <p className="mt-1.5 text-sm font-medium text-neutral-700">
                Click <strong>Set Sail</strong> or <strong>Log in</strong> to authenticate with
                Google or Email—you&apos;ll land directly on your first-link studio.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Part 9: Grand Line Ocean Sign-Off Banner */}
      <section id="privacy" className="bg-[#071E3D] px-4 py-16 text-white sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-[#FACC15]">
              <ShieldCheck className="h-4 w-4" />
              Sea-Prism Privacy · Zero Raw IPs Stored
            </div>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-5xl">
              Claim Your Link Bounty.
              <br />
              Set Sail Today.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-md border-2 border-[#FACC15] bg-[#FACC15] px-6 py-3.5 text-sm font-black text-[#111111] transition hover:bg-[#FDE047]"
            >
              <span>Create Free Account</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="rounded-md border-2 border-white/30 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
            >
              Log in
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
