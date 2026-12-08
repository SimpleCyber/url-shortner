'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Globe,
  Link2,
  MonitorSmartphone,
  ShieldCheck,
  Tag,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type {
  AnalyticsSummaryDTO,
  AnalyticsWindow,
  BreakdownItem,
  CampaignDTO,
  LinkDTO,
} from '@/shared/types';
import { apiClient } from '@/frontend/lib/api-client';
import { EngagementChart } from '@/frontend/components/AnalyticsOverviewCard';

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
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <Icon className="h-4 w-4 text-[#2A5BD7]" />
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-slate-500">{emptyLabel}</p>
      ) : (
        <div className="space-y-2.5">
          {items.slice(0, 8).map((item) => (
            <div key={item.key} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-medium text-slate-800">{item.key}</span>
                <span className="shrink-0 font-semibold text-slate-700">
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

  const [windowRange, setWindowRange] = useState<AnalyticsWindow>('7d');
  const [linkId, setLinkId] = useState(initialLinkId);
  const [campaignId, setCampaignId] = useState(initialCampaignId);

  const [links, setLinks] = useState<LinkDTO[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignDTO[]>([]);
  const [summary, setSummary] = useState<AnalyticsSummaryDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([apiClient.listLinks(), apiClient.listCampaigns()])
      .then(([linksRes, campaignsRes]) => {
        setLinks(linksRes.links);
        setCampaigns(campaignsRes.campaigns);
      })
      .catch(() => {
        // Non-fatal for filter dropdowns
      });
  }, []);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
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
      setLoading(false);
    }
  }, [windowRange, linkId, campaignId]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const totalClicks = summary?.totalClicks ?? 0;
  const prevClicks = summary?.previousPeriodClicks ?? 0;
  const delta = summary?.deltaPercent ?? 0;

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Click &amp; Visitor Analytics
          </h1>
          <p className="inline-flex items-center gap-1.5 text-xs text-slate-600">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Privacy-safe telemetry: hashed IP, coarse country, referrer host, device/OS/browser &amp; UTMs.
          </p>
        </div>

        <div
          role="group"
          aria-label="Analytics window selector"
          className="inline-flex self-start rounded-xl border border-slate-200 bg-white p-1 shadow-xs"
        >
          {(['1d', '7d', '30d'] as AnalyticsWindow[]).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setWindowRange(w)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                windowRange === w
                  ? 'bg-[#2A5BD7] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {w}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-slate-600">Filter by Link</label>
          <select
            value={linkId}
            onChange={(e) => setLinkId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#2A5BD7] focus:bg-white focus:outline-none"
          >
            <option value="">All links</option>
            {links.map((l) => (
              <option key={l.id} value={l.id}>
                /r/{l.alias} — {l.title || l.destinationUrl}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600">
            Filter by Campaign
          </label>
          <select
            value={campaignId}
            onChange={(e) => setCampaignId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#2A5BD7] focus:bg-white focus:outline-none"
          >
            <option value="">All campaigns</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Time Series Chart Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-wrap items-baseline gap-3">
          <span className="text-3xl font-extrabold text-slate-900">
            {loading ? '—' : totalClicks.toLocaleString()}
          </span>
          <span className="text-sm font-medium text-slate-600">total engagements</span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              delta >= 0
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            {delta >= 0 ? (
              <TrendingUp className="h-3.5 w-3.5" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5" />
            )}
            {delta >= 0 ? `+${delta}%` : `${delta}%`} vs {prevClicks.toLocaleString()} prev
          </span>
        </div>

        <EngagementChart points={summary?.timeSeries ?? []} heightClass="h-56 sm:h-64" />
      </section>

      {/* Top Links & Top Campaigns */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <Link2 className="h-4 w-4 text-[#2A5BD7]" />
            <h3 className="text-sm font-bold text-slate-900">Top Links</h3>
          </div>
          {(summary?.topLinks ?? []).length === 0 ? (
            <p className="text-xs text-slate-500">No link clicks recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {summary?.topLinks.map((item) => (
                <div
                  key={item.linkId}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono font-semibold text-slate-900">
                      /r/{item.alias}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">{item.destinationUrl}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 font-bold text-slate-800 ring-1 ring-slate-200">
                    {item.clicks}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <Tag className="h-4 w-4 text-[#EE6123]" />
            <h3 className="text-sm font-bold text-slate-900">Top Campaigns</h3>
          </div>
          {(summary?.topCampaigns ?? []).length === 0 ? (
            <p className="text-xs text-slate-500">No campaign clicks recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {summary?.topCampaigns.map((item) => (
                <div
                  key={item.campaignId}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
                >
                  <span className="truncate font-semibold text-slate-900">{item.name}</span>
                  <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 font-bold text-slate-800 ring-1 ring-slate-200">
                    {item.clicks}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Telemetry Breakdowns Grid */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <BreakdownCard title="Referrers" items={summary?.referrers ?? []} icon={Globe} />
        <BreakdownCard
          title="UTM Sources"
          items={summary?.utmSources ?? []}
          icon={Tag}
        />
        <BreakdownCard
          title="UTM Campaigns"
          items={summary?.utmCampaigns ?? []}
          icon={Tag}
        />
        <BreakdownCard
          title="Devices"
          items={summary?.devices ?? []}
          icon={MonitorSmartphone}
        />
        <BreakdownCard
          title="Operating Systems"
          items={summary?.operatingSystems ?? []}
          icon={MonitorSmartphone}
        />
        <BreakdownCard
          title="Browsers"
          items={summary?.browsers ?? []}
          icon={Globe}
        />
        <BreakdownCard
          title="Coarse Countries"
          items={summary?.countries ?? []}
          icon={Globe}
        />
      </section>
    </div>
  );
}
