'use client';

import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Copy,
  FolderKanban,
  Globe,
  Home,
  Link2,
  Plus,
  QrCode,
  Search,
  TrendingUp,
} from 'lucide-react';

type DemoTab = 'overview' | 'links' | 'qr' | 'campaigns';
type DemoRange = '1d' | '7d' | '30d';

interface DemoLink {
  id: string;
  alias: string;
  destination: string;
  clicks: number;
  campaign: string;
  created: string;
}

const INITIAL_DEMO_LINKS: DemoLink[] = [
  {
    id: '1',
    alias: 'launch-26',
    destination: 'https://acme.co/products/spring-release?utm_source=newsletter',
    clicks: 642,
    campaign: 'Spring Launch',
    created: '2h ago',
  },
  {
    id: '2',
    alias: 'qr-menu',
    destination: 'https://bistro.example/menu/seasonal-tasting',
    clicks: 418,
    campaign: 'In-Store QR',
    created: '1d ago',
  },
  {
    id: '3',
    alias: 'vip-deck',
    destination: 'https://docs.example.com/investor-overview-2026',
    clicks: 224,
    campaign: 'Direct Outreach',
    created: '3d ago',
  },
];

const DEMO_SERIES: Record<DemoRange, { total: number; delta: string; points: Array<{ label: string; v: number }> }> = {
  '1d': {
    total: 342,
    delta: '+14%',
    points: [
      { label: '08:00', v: 24 },
      { label: '11:00', v: 58 },
      { label: '14:00', v: 76 },
      { label: '17:00', v: 92 },
      { label: '20:00', v: 54 },
      { label: '23:00', v: 38 },
    ],
  },
  '7d': {
    total: 1284,
    delta: '+22%',
    points: [
      { label: 'Mon', v: 110 },
      { label: 'Tue', v: 165 },
      { label: 'Wed', v: 210 },
      { label: 'Thu', v: 185 },
      { label: 'Fri', v: 245 },
      { label: 'Sat', v: 190 },
      { label: 'Sun', v: 179 },
    ],
  },
  '30d': {
    total: 5910,
    delta: '+31%',
    points: [
      { label: 'W1', v: 980 },
      { label: 'W2', v: 1240 },
      { label: 'W3', v: 1620 },
      { label: 'W4', v: 2070 },
    ],
  },
};

const DEMO_CAMPAIGNS = [
  { name: 'Spring Launch', source: 'newsletter', medium: 'email', clicks: 642, pct: 78 },
  { name: 'In-Store QR', source: 'poster', medium: 'print', clicks: 418, pct: 52 },
  { name: 'Direct Outreach', source: 'linkedin', medium: 'social', clicks: 224, pct: 31 },
];

/** Allied Pirate Crew SVGs (original geometric nautical marks) */
export function CustomerLogosStrip() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <p className="text-center text-xs font-black uppercase tracking-widest text-[#B91C1C]">
        Trusted by Grand Line Fleets &amp; Creator Crews
      </p>
      <div className="mt-6 grid grid-cols-2 items-center justify-items-center gap-6 text-neutral-700 sm:grid-cols-3 md:grid-cols-6">
        {/* Strawhat Labs */}
        <div className="flex items-center gap-2 transition hover:text-[#111111]">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <ellipse cx="12" cy="14" rx="10" ry="3.5" />
            <path d="M6 13 C6 7, 18 7, 18 13" />
          </svg>
          <span className="text-sm font-black tracking-tight">Strawhat</span>
        </div>

        {/* RedForce */}
        <div className="flex items-center gap-2 transition hover:text-[#111111]">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M4 20 L20 4 M4 4 L20 20" strokeLinecap="round" />
          </svg>
          <span className="text-sm font-black tracking-tight">RedForce</span>
        </div>

        {/* SunnyShip */}
        <div className="flex items-center gap-2 transition hover:text-[#111111]">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
            <circle cx="12" cy="12" r="5" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span className="text-sm font-black tracking-tight">SunnyShip</span>
        </div>

        {/* HeartCrew */}
        <div className="flex items-center gap-2 transition hover:text-[#111111]">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <circle cx="12" cy="12" r="8" />
            <circle cx="12" cy="12" r="2.5" fill="currentColor" />
          </svg>
          <span className="text-sm font-black tracking-tight">HeartCrew</span>
        </div>

        {/* GrandLine */}
        <div className="flex items-center gap-2 transition hover:text-[#111111]">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M12 3v18M5 10c0 5 3.5 9 7 9s7-4 7-9" strokeLinecap="round" />
            <circle cx="12" cy="5" r="2" />
          </svg>
          <span className="text-sm font-black tracking-tight">GrandLine</span>
        </div>

        {/* CrossGuild */}
        <div className="flex items-center gap-2 transition hover:text-[#111111]">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <polygon points="12 3 21 19 3 19" strokeLinejoin="round" />
          </svg>
          <span className="text-sm font-black tracking-tight">CrossGuild</span>
        </div>
      </div>
    </div>
  );
}

/** Deterministic SVG QR illustration for the zero-API demo */
function DemoQrSvg({ color, seed }: { color: string; seed: string }) {
  const cells = useMemo(() => {
    const grid: boolean[] = [];
    let hash = 0;
    for (let i = 0; i < seed.length; i += 1) {
      hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }
    for (let r = 0; r < 11; r += 1) {
      for (let c = 0; c < 11; c += 1) {
        const inTopLeft = r < 4 && c < 4;
        const inTopRight = r < 4 && c > 6;
        const inBottomLeft = r > 6 && c < 4;
        if (inTopLeft || inTopRight || inBottomLeft) {
          grid.push(false);
        } else {
          hash = (hash * 1664525 + 1013904223) >>> 0;
          grid.push((hash & 1) === 1);
        }
      }
    }
    return grid;
  }, [seed]);

  return (
    <svg viewBox="0 0 130 130" className="h-32 w-32 rounded-md border border-[#E5E5E5] bg-white p-2" role="img" aria-label="Interactive demo QR code">
      {/* 3 Finder Squares */}
      {[
        { x: 10, y: 10 },
        { x: 90, y: 10 },
        { x: 10, y: 90 },
      ].map((pos, idx) => (
        <g key={idx}>
          <rect x={pos.x} y={pos.y} width="30" height="30" rx="4" fill="none" stroke={color} strokeWidth="4" />
          <rect x={pos.x + 9} y={pos.y + 9} width="12" height="12" rx="2" fill={color} />
        </g>
      ))}
      {/* Data Modules */}
      {cells.map((on, i) => {
        if (!on) return null;
        const r = Math.floor(i / 11);
        const c = i % 11;
        return (
          <rect
            key={i}
            x={10 + c * 10}
            y={10 + r * 10}
            width="8"
            height="8"
            rx="1.5"
            fill={color}
          />
        );
      })}
    </svg>
  );
}

export function LandingInteractiveDemo() {
  const [activeTab, setActiveTab] = useState<DemoTab>('overview');
  const [range, setRange] = useState<DemoRange>('7d');
  const [links, setLinks] = useState<DemoLink[]>(INITIAL_DEMO_LINKS);
  const [urlInput, setUrlInput] = useState('https://example.com/product-launch-2026');
  const [aliasInput, setAliasInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qrColor, setQrColor] = useState('#111111');
  const [qrLabel, setQrLabel] = useState('https://lnk.st/launch-26');

  const series = DEMO_SERIES[range];

  const handleDemoShorten = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    const cleanAlias =
      aliasInput
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, '') || `lnk-${Math.random().toString(36).slice(2, 6)}`;

    const newLink: DemoLink = {
      id: String(Date.now()),
      alias: cleanAlias,
      destination: trimmed,
      clicks: 1,
      campaign: 'Interactive Demo',
      created: 'Just now',
    };
    setLinks((prev) => [newLink, ...prev]);
    setAliasInput('');
    setUrlInput('');
  };

  const handleCopy = (id: string, alias: string) => {
    setCopiedId(id);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(`https://lnk.st/${alias}`).catch(() => {});
    }
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const filteredLinks = links.filter(
    (l) =>
      l.alias.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.destination.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // Build SVG path for the dummy analytics chart
  const chartPath = useMemo(() => {
    const pts = series.points;
    const w = 520;
    const h = 130;
    const maxV = Math.max(1, ...pts.map((p) => p.v));
    const coords = pts.map((p, i) => ({
      x: pts.length > 1 ? 16 + (i * (w - 32)) / (pts.length - 1) : w / 2,
      y: 16 + (h - 32) - (p.v / maxV) * (h - 32),
    }));
    const line = coords
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
    const area = `${line} L ${coords[coords.length - 1].x.toFixed(1)} ${h - 16} L ${coords[0].x.toFixed(1)} ${h - 16} Z`;
    return { coords, line, area, w, h };
  }, [series]);

  return (
    <div className="mx-auto w-full max-w-5xl overflow-hidden rounded-xl border border-[#E2E7F0] bg-white shadow-lg">
      {/* Window Chrome */}
      <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-neutral-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-neutral-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-neutral-300" />
        </div>
        <div className="rounded-md border border-[#E5E7EB] bg-white px-3 py-0.5 font-mono text-[11px] text-neutral-500">
          app.linkstudio.local / workspace-demo
        </div>
        <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
          Interactive Sandbox
        </span>
      </div>

      {/* App Shell Frame */}
      <div className="grid min-h-[420px] grid-cols-1 md:grid-cols-[180px_1fr]">
        {/* Mini Sidebar */}
        <aside className="flex flex-row items-center gap-1 overflow-x-auto border-b border-[#E5E7EB] bg-white p-2 md:flex-col md:items-stretch md:border-b-0 md:border-r md:p-3">
          <div className="hidden items-center gap-2 px-2 pb-3 md:flex">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Demo logo" className="h-6 w-6 rounded object-contain" />
            <span className="text-xs font-extrabold text-[#111111]">LinkStudio</span>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="mb-0 hidden items-center justify-center gap-1.5 rounded-md bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white md:mb-2 md:flex"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create new</span>
          </button>

          {(
            [
              { id: 'overview', label: 'Home', icon: Home },
              { id: 'links', label: `Links (${links.length})`, icon: Link2 },
              { id: 'qr', label: 'QR Studio', icon: QrCode },
              { id: 'campaigns', label: 'Campaigns', icon: FolderKanban },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex shrink-0 items-center gap-2 rounded-md px-2.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-neutral-100 text-[#111111]'
                    : 'text-neutral-500 hover:bg-neutral-50 hover:text-[#111111]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Interactive Canvas */}
        <div className="bg-[#FAFAFA] p-4 sm:p-6">
          {activeTab === 'overview' && (
            <div className="space-y-5">
              {/* Quick Create Sandbox */}
              <form
                onSubmit={handleDemoShorten}
                className="rounded-lg border border-[#E5E7EB] bg-white p-4 shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#111111]">
                    Try shortening a link (local demo — no API call)
                  </p>
                  <span className="text-[11px] text-neutral-400">Instant preview</span>
                </div>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://example.com/my-long-url"
                    className="flex-1 rounded-md border border-[#D4D4D8] bg-white px-3 py-2 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                  <div className="flex items-center rounded-md border border-[#D4D4D8] bg-white px-2.5">
                    <Globe className="mr-1.5 h-3.5 w-3.5 text-neutral-400" />
                    <span className="text-xs font-semibold text-neutral-500">/</span>
                    <input
                      type="text"
                      value={aliasInput}
                      onChange={(e) => setAliasInput(e.target.value)}
                      placeholder="alias"
                      className="w-24 bg-transparent py-2 pl-1 text-xs text-[#111111] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-md bg-[#111111] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#262626]"
                  >
                    Create link
                  </button>
                </div>
              </form>

              {/* Analytics Card */}
              <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-neutral-500">
                      Total engagements, last {range}
                    </p>
                    <div className="mt-0.5 flex items-baseline gap-2">
                      <span className="text-2xl font-extrabold tabular-nums text-[#111111]">
                        {series.total.toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <TrendingUp className="h-3 w-3" />
                        {series.delta}
                      </span>
                    </div>
                  </div>
                  <div className="inline-flex rounded-md border border-[#E5E7EB] bg-[#F4F6FA] p-0.5">
                    {(['1d', '7d', '30d'] as DemoRange[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRange(r)}
                        className={`rounded px-2.5 py-1 text-[11px] font-semibold transition ${
                          range === r
                            ? 'bg-white text-[#111111] shadow-2xs'
                            : 'text-neutral-500 hover:text-[#111111]'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <svg viewBox={`0 0 ${chartPath.w} ${chartPath.h}`} className="mt-3 h-32 w-full">
                  <defs>
                    <linearGradient id="demoArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#111111" stopOpacity="0.14" />
                      <stop offset="100%" stopColor="#111111" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>
                  <path d={chartPath.area} fill="url(#demoArea)" />
                  <path d={chartPath.line} fill="none" stroke="#111111" strokeWidth="2.2" strokeLinecap="round" />
                  {chartPath.coords.map((pt, i) => (
                    <g key={series.points[i].label}>
                      <circle cx={pt.x} cy={pt.y} r="3.5" fill="#111111" />
                      <text
                        x={pt.x}
                        y={chartPath.h - 2}
                        textAnchor="middle"
                        className="fill-neutral-400 text-[9px]"
                      >
                        {series.points[i].label}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            </div>
          )}

          {activeTab === 'links' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter demo links..."
                    className="w-full rounded-md border border-[#E5E7EB] bg-white py-1.5 pl-8 pr-3 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>

              <div className="divide-y divide-[#E5E7EB] rounded-lg border border-[#E5E7EB] bg-white">
                {filteredLinks.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#111111]">
                          lnk.st/{item.alias}
                        </span>
                        <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium text-neutral-600">
                          {item.campaign}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-neutral-500">
                        {item.destination}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums text-neutral-700">
                        <BarChart3 className="h-3.5 w-3.5 text-neutral-400" />
                        {item.clicks}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(item.id, item.alias)}
                        className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#111111] hover:bg-neutral-50"
                      >
                        {copiedId === item.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'qr' && (
            <div className="flex flex-col items-start gap-6 rounded-lg border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
              <DemoQrSvg color={qrColor} seed={qrLabel} />
              <div className="flex-1 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#111111]">
                    QR Target URL
                  </label>
                  <input
                    type="text"
                    value={qrLabel}
                    onChange={(e) => setQrLabel(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#D4D4D8] px-3 py-1.5 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#111111]">Brand Color</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    {['#111111', '#2A5BD7', '#EE6123', '#0F766E'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-label={`Select color ${c}`}
                        onClick={() => setQrColor(c)}
                        className={`h-6 w-6 rounded-full border-2 transition ${
                          qrColor === c ? 'border-[#111111] scale-110' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'campaigns' && (
            <div className="space-y-3 rounded-lg border border-[#E5E7EB] bg-white p-4">
              <p className="text-xs font-bold text-[#111111]">UTM Campaign Performance</p>
              <div className="space-y-3">
                {DEMO_CAMPAIGNS.map((c) => (
                  <div key={c.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#111111]">
                        {c.name}{' '}
                        <span className="font-mono text-[10px] text-neutral-400">
                          ({c.source} / {c.medium})
                        </span>
                      </span>
                      <span className="font-bold tabular-nums text-[#111111]">
                        {c.clicks} clicks
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100">
                      <div
                        className="h-full rounded-full bg-[#111111]"
                        style={{ width: `${c.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
