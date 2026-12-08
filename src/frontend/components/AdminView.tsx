'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { BarChart3, Link2, Lock, ShieldCheck } from 'lucide-react';
import { isAdminEmail } from '@/shared/admin';
import type { LinkDTO } from '@/shared/types';
import { apiClient } from '@/frontend/lib/api-client';
import { PageNotFound404 } from '@/frontend/components/PageNotFound404';
import { subscribeAuthState, type AuthUser } from '@/frontend/lib/firebase-auth';

export function AdminView() {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [links, setLinks] = useState<LinkDTO[]>([]);
  const [campaignCount, setCampaignCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = subscribeAuthState(setAuthUser);
    return () => unsub();
  }, []);

  const isAdmin = isAdminEmail(authUser?.email);

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    Promise.all([apiClient.listLinks(), apiClient.listCampaigns()])
      .then(([linksRes, campaignsRes]) => {
        setLinks(linksRes.links);
        setCampaignCount(campaignsRes.campaigns.length);
      })
      .catch(() => {
        // Non-fatal
      })
      .finally(() => setLoading(false));
  }, [isAdmin]);

  if (!isAdmin) {
    return <PageNotFound404 backHref="/dashboard" />;
  }

  const totalClicks = links.reduce((sum, l) => sum + (l.clickCount || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Console
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#111111]">
            Workspace Administration
          </h1>
          <p className="text-xs text-slate-500">Signed in as {authUser?.email}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-[#DBE0EB] bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Total Short Links</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-[#111111]">
            {loading ? '—' : links.length}
          </p>
        </div>
        <div className="rounded-lg border border-[#DBE0EB] bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Total Clicks</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-[#111111]">
            {loading ? '—' : totalClicks}
          </p>
        </div>
        <div className="rounded-lg border border-[#DBE0EB] bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Active Campaigns</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-[#111111]">
            {loading ? '—' : campaignCount}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          href="/links"
          className="flex items-center gap-3 rounded-lg border border-[#DBE0EB] bg-white p-4 transition hover:border-[#111111]"
        >
          <Link2 className="h-5 w-5 text-[#2A5BD7]" />
          <div>
            <p className="text-sm font-bold text-[#111111]">Manage Links</p>
            <p className="text-xs text-slate-500">Inspect, disable, or delete links</p>
          </div>
        </Link>
        <Link
          href="/analytics"
          className="flex items-center gap-3 rounded-lg border border-[#DBE0EB] bg-white p-4 transition hover:border-[#111111]"
        >
          <BarChart3 className="h-5 w-5 text-[#2A5BD7]" />
          <div>
            <p className="text-sm font-bold text-[#111111]">Analytics</p>
            <p className="text-xs text-slate-500">Inspect per-link telemetry</p>
          </div>
        </Link>
        <Link
          href="/settings"
          className="flex items-center gap-3 rounded-lg border border-[#DBE0EB] bg-white p-4 transition hover:border-[#111111]"
        >
          <Lock className="h-5 w-5 text-[#2A5BD7]" />
          <div>
            <p className="text-sm font-bold text-[#111111]">Security &amp; Settings</p>
            <p className="text-xs text-slate-500">Workspace &amp; privacy safeguards</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
