'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Globe,
  Layers,
  MonitorSmartphone,
  Plus,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import type {
  AnalyticsSummaryDTO,
  AnalyticsWindow,
  BreakdownItem,
  CampaignDTO,
  LinkDTO,
} from '@/shared/types';
import { apiClient } from '@/frontend/lib/api-client';
import { useWorkspace } from '@/frontend/hooks/use-workspace';
import { AnalyticsOverviewCard } from '@/frontend/components/AnalyticsOverviewCard';
import { SiteFavicon, extractHostname } from '@/frontend/components/SiteFavicon';
import { subscribeAuthState, type AuthUser } from '@/frontend/lib/firebase-auth';

function MiniSparkline({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 240 52" className="h-12 w-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="cardSparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.01" />
        </linearGradient>
      </defs>
      {active ? (
        <>
          <path
            d="M 0 46 L 80 46 C 100 46, 112 12, 130 12 C 148 12, 160 46, 180 46 L 240 46 L 240 50 L 0 50 Z"
            fill="url(#cardSparkFill)"
          />
          <path
            d="M 0 46 L 80 46 C 100 46, 112 12, 130 12 C 148 12, 160 46, 180 46 L 240 46"
            fill="none"
            stroke="#60A5FA"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      ) : (
        <line
          x1="0"
          y1="46"
          x2="240"
          y2="46"
          stroke="#93C5FD"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

function BreakdownCard({
  title,
  items,
  icon: Icon,
  emptyLabel = 'No data recorded yet',
}: {
  title: string;
  items: BreakdownItem[];
  icon: React.ComponentType<{ className?: string }>;
  emptyLabel?: string;
}) {
  return (
    <div className="rounded-lg border border-[#DBE0EB] bg-white p-5 shadow-xs">
      <div className="mb-3 flex items-center gap-2">
        <Icon className="h-4 w-4 text-[#2A5BD7]" />
        <h3 className="text-sm font-bold text-[#0B1736]">{title}</h3>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-slate-500">{emptyLabel}</p>
      ) : (
        <div className="space-y-2.5">
          {items.slice(0, 8).map((item) => (
            <div key={item.key} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-medium text-slate-800">{item.key}</span>
                <span className="shrink-0 font-semibold tabular-nums text-slate-700">
                  {item.clicks} ({item.share}%)
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#2A5BD7]"
                  style={{ width: `${Math.min(100, Math.max(2, item.share))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AnalyticsDashboard() {
  const searchParams = useSearchParams();
  const initialLinkId = searchParams.get('linkId') ?? '';
  const initialCampaignId = searchParams.get('campaignId') ?? '';
  const { workspace } = useWorkspace();

  const [windowRange, setWindowRange] = useState<AnalyticsWindow>('7d');
  const [linkId, setLinkId] = useState(initialLinkId);
  const [campaignId, setCampaignId] = useState(initialCampaignId);
  const [windowMenuOpen, setWindowMenuOpen] = useState(false);
  const [campaignMenuOpen, setCampaignMenuOpen] = useState(false);
  const windowMenuRef = useRef<HTMLDivElement | null>(null);
  const campaignMenuRef = useRef<HTMLDivElement | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);

  const [links, setLinks] = useState<LinkDTO[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignDTO[]>([]);
  const [loadingLinks, setLoadingLinks] = useState(true);
  const [summary, setSummary] = useState<AnalyticsSummaryDTO | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeAuthState(setAuthUser);
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!windowMenuOpen && !campaignMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (windowMenuOpen && windowMenuRef.current && !windowMenuRef.current.contains(target)) {
        setWindowMenuOpen(false);
      }
      if (
        campaignMenuOpen &&
        campaignMenuRef.current &&
        !campaignMenuRef.current.contains(target)
      ) {
        setCampaignMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWindowMenuOpen(false);
        setCampaignMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [windowMenuOpen, campaignMenuOpen]);

  useEffect(() => {
    if (!workspace) return;
    const cacheKey = `analytics_links_${workspace.id}`;
    if (typeof window !== 'undefined') {
      try {
        const cached = window.sessionStorage.getItem(cacheKey);
        if (cached) {
          const parsed = JSON.parse(cached) as LinkDTO[];
          if (Array.isArray(parsed)) {
            setLinks(parsed);
            setLoadingLinks(false);
          }
        }
      } catch {
        // Ignore cache parse error
      }
    }

    Promise.all([apiClient.listLinks(), apiClient.listCampaigns()])
      .then(([linksRes, campaignsRes]) => {
        setLinks(linksRes.links);
        setCampaigns(campaignsRes.campaigns);
        if (typeof window !== 'undefined') {
          try {
            window.sessionStorage.setItem(cacheKey, JSON.stringify(linksRes.links));
          } catch {
            // Ignore storage quota errors
          }
        }
      })
      .catch(() => {
        // Non-fatal
      })
      .finally(() => {
        setLoadingLinks(false);
      });
  }, [workspace]);

  const loadAnalytics = useCallback(async () => {
    if (!linkId && !campaignId) {
      // Main overview stays fast using link click counts; fetch summary only if needed
      setSummary(null);
      setLoadingSummary(false);
      return;
    }

    setLoadingSummary(true);
    setErrorMsg(null);
    try {
      const data = await apiClient.getAnalytics({
        window: windowRange,
        ...(linkId ? { linkId } : {}),
        ...(campaignId ? { campaignId } : {}),
      });
      setSummary(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load analytics.');
    } finally {
      setLoadingSummary(false);
    }
  }, [windowRange, linkId, campaignId]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const selectedLink = useMemo(
    () => links.find((l) => l.id === linkId) ?? null,
    [links, linkId],
  );

  const aggregateClicks = useMemo(
    () => links.reduce((sum, item) => sum + (item.clickCount || 0), 0),
    [links],
  );

  const displayedClicks = selectedLink ? (summary?.totalClicks ?? selectedLink.clickCount) : aggregateClicks;
  const windowPhrase =
    windowRange === '1d'
      ? 'last 24 hours'
      : windowRange === '30d'
        ? 'last 30 days'
        : 'last 7 days';
  const greetingName = authUser?.displayName || authUser?.email?.split('@')[0] || 'there';

  return (
    <div className="space-y-6">
      {/* HelpDeck-style Greeting Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 sm:text-base">
          <span>
            Hey <span className="font-semibold text-[#111111]">{greetingName}</span>, you got{' '}
            <span className="font-bold tabular-nums text-[#111111]">
              {loadingLinks && links.length === 0 ? '—' : displayedClicks.toLocaleString()}
            </span>{' '}
            {displayedClicks === 1 ? 'click' : 'clicks'} in the
          </span>
          <div ref={windowMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setWindowMenuOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={windowMenuOpen}
              aria-label="Analytics time range"
              className="inline-flex items-center gap-2 rounded-lg border border-[#E2E7F0] bg-white px-3 py-1 text-sm font-semibold text-[#111111] shadow-2xs transition hover:border-slate-300 focus:border-[#2A5BD7] focus:outline-none"
            >
              <span>{windowPhrase}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-150 ${
                  windowMenuOpen ? 'rotate-180 text-[#2A5BD7]' : ''
                }`}
              />
            </button>

            {windowMenuOpen && (
              <div
                role="listbox"
                aria-label="Analytics time range options"
                className="absolute left-0 z-30 mt-1.5 w-44 rounded-xl border border-[#E2E7F0] bg-white p-1.5 shadow-lg"
              >
                {(
                  [
                    { value: '1d', label: 'last 24 hours' },
                    { value: '7d', label: 'last 7 days' },
                    { value: '30d', label: 'last 30 days' },
                  ] as const
                ).map((opt) => {
                  const selected = windowRange === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        setWindowRange(opt.value);
                        setWindowMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs font-semibold transition ${
                        selected
                          ? 'bg-[#EEF4FF] text-[#2A5BD7] dark:bg-slate-800 dark:text-[#8CB4FF]'
                          : 'text-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {selected && <Check className="h-3.5 w-3.5 text-[#2A5BD7] dark:text-[#8CB4FF]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {campaigns.length > 0 && (
            <div ref={campaignMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setCampaignMenuOpen((prev) => !prev)}
                aria-haspopup="listbox"
                aria-expanded={campaignMenuOpen}
                aria-label="Filter by campaign"
                className="inline-flex items-center gap-2 rounded-lg border border-[#E2E7F0] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-slate-300 focus:border-[#2A5BD7] focus:outline-none"
              >
                <span className="max-w-[140px] truncate">
                  {campaignId
                    ? (campaigns.find((c) => c.id === campaignId)?.name ?? 'Campaign')
                    : 'All campaigns'}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-150 ${
                    campaignMenuOpen ? 'rotate-180 text-[#2A5BD7]' : ''
                  }`}
                />
              </button>

              {campaignMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Campaign filter options"
                  className="absolute right-0 z-30 mt-1.5 max-h-60 w-52 overflow-y-auto rounded-xl border border-[#E2E7F0] bg-white p-1.5 shadow-lg"
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={campaignId === ''}
                    onClick={() => {
                      setCampaignId('');
                      setCampaignMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs font-semibold transition ${
                      campaignId === ''
                        ? 'bg-[#EEF4FF] text-[#2A5BD7] dark:bg-slate-800 dark:text-[#8CB4FF]'
                        : 'text-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span>All campaigns</span>
                    {campaignId === '' && (
                      <Check className="h-3.5 w-3.5 text-[#2A5BD7] dark:text-[#8CB4FF]" />
                    )}
                  </button>
                  <div className="my-1 h-px bg-slate-100 dark:bg-slate-800" />
                  {campaigns.map((c) => {
                    const selected = campaignId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          setCampaignId(c.id);
                          setCampaignMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-left text-xs font-medium transition ${
                          selected
                            ? 'bg-[#EEF4FF] font-semibold text-[#2A5BD7] dark:bg-slate-800 dark:text-[#8CB4FF]'
                            : 'text-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <span className="truncate">{c.name}</span>
                        {selected && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#2A5BD7] dark:text-[#8CB4FF]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#111111] shadow-2xs transition hover:bg-neutral-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Link</span>
          </Link>
        </div>
      </div>

      {/* Active Link Tab Bar (shown when a specific link card is clicked) */}
      {selectedLink && (
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E2E7F0] pb-3">
          <button
            type="button"
            onClick={() => setLinkId('')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E7F0] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-[#111111]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All links</span>
          </button>

          <div className="flex flex-1 items-center gap-1.5 overflow-x-auto">
            {links.map((item) => {
              const active = item.id === linkId;
              const label =
                item.title || extractHostname(item.destinationUrl) || `/r/${item.alias}`;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLinkId(item.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border-[#111111] bg-[#111111] text-white'
                      : 'border-[#E2E7F0] bg-white text-slate-600 hover:bg-slate-50 hover:text-[#111111]'
                  }`}
                >
                  <SiteFavicon url={item.destinationUrl} className="h-3.5 w-3.5" />
                  <span className="max-w-[140px] truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Simple 3-Column Sparkline Card Grid (Main /analytics page) */}
      {!selectedLink && !campaignId && (
        <section
          aria-label="Links sparkline overview"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {loadingLinks && links.length === 0 ? (
            [0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-40 animate-pulse rounded-xl border border-[#DBE0EB] bg-white p-5"
              >
                <div className="h-4 w-32 rounded bg-slate-200" />
                <div className="mt-6 h-12 w-full rounded bg-slate-100" />
                <div className="mt-5 h-3 w-20 rounded bg-slate-200" />
              </div>
            ))
          ) : (
            <>
              {/* All Links Aggregate Card */}
              <div className="flex flex-col justify-between rounded-xl border border-[#DBE0EB] bg-white p-5 text-left shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-50 text-violet-600">
                    <Layers className="h-3.5 w-3.5" />
                  </span>
                  <span className="truncate text-sm font-bold text-[#111111]">
                    {links.length} {links.length === 1 ? 'link' : 'links'}
                  </span>
                </div>

                <div className="my-3">
                  <MiniSparkline active={aggregateClicks > 0} />
                </div>

                <p className="text-xs text-slate-500">
                  <span className="font-bold tabular-nums text-[#111111]">{aggregateClicks}</span>{' '}
                  {aggregateClicks === 1 ? 'click' : 'clicks'} ({windowPhrase})
                </p>
              </div>

              {/* Individual Clickable Link Cards with Favicons */}
              {links.map((item) => {
                const cardTitle =
                  item.title || extractHostname(item.destinationUrl) || `/r/${item.alias}`;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLinkId(item.id)}
                    className="flex flex-col justify-between rounded-xl border border-[#DBE0EB] bg-white p-5 text-left shadow-2xs transition hover:border-[#60A5FA] hover:shadow-md"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <SiteFavicon url={item.destinationUrl} className="h-5 w-5" />
                      <span className="truncate text-sm font-bold text-[#111111]">
                        {cardTitle}
                      </span>
                    </div>

                    <div className="my-3">
                      <MiniSparkline active={item.clickCount > 0} />
                    </div>

                    <p className="text-xs text-slate-500">
                      <span className="font-bold tabular-nums text-[#111111]">
                        {item.clickCount}
                      </span>{' '}
                      {item.clickCount === 1 ? 'click' : 'clicks'}
                    </p>
                  </button>
                );
              })}
            </>
          )}
        </section>
      )}

      {/* Detailed Analytics & Breakdowns (Shown ONLY inside a selected link or campaign tab) */}
      {(selectedLink || campaignId) && (
        <>
          <AnalyticsOverviewCard
            analytics={summary}
            windowRange={windowRange}
            onWindowChange={setWindowRange}
            loading={loadingSummary}
          />

          <section className="space-y-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>
                Privacy-safe telemetry: hashed IP, coarse country, referrer host,
                device/OS/browser &amp; UTMs.
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <BreakdownCard title="Referrers" items={summary?.referrers ?? []} icon={Globe} />
              <BreakdownCard title="UTM Sources" items={summary?.utmSources ?? []} icon={Tag} />
              <BreakdownCard
                title="UTM Campaigns"
                items={summary?.utmCampaigns ?? []}
                icon={Tag}
              />
              <BreakdownCard title="Devices" items={summary?.devices ?? []} icon={MonitorSmartphone} />
              <BreakdownCard
                title="Operating Systems"
                items={summary?.operatingSystems ?? []}
                icon={MonitorSmartphone}
              />
              <BreakdownCard title="Browsers" items={summary?.browsers ?? []} icon={Globe} />
              <BreakdownCard
                title="Coarse Countries"
                items={summary?.countries ?? []}
                icon={Globe}
              />
            </div>
          </section>
        </>
      )}
    </div>
  );
}
