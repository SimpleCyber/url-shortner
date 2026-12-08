'use client';

import React, { useCallback, useEffect, useState } from 'react';
import type {
  AnalyticsSummaryDTO,
  AnalyticsWindow,
  CampaignDTO,
} from '@/shared/types';
import { apiClient } from '@/frontend/lib/api-client';
import { useWorkspace } from '@/frontend/hooks/use-workspace';
import { QuickCreateCard } from '@/frontend/components/QuickCreateCard';
import { AnalyticsOverviewCard } from '@/frontend/components/AnalyticsOverviewCard';
import { FirstLinkStudio } from '@/frontend/components/FirstLinkStudio';

export function HomeDashboard() {
  const { workspace } = useWorkspace();
  const [campaigns, setCampaigns] = useState<CampaignDTO[]>([]);
  const [windowRange, setWindowRange] = useState<AnalyticsWindow>('7d');
  const [analytics, setAnalytics] = useState<AnalyticsSummaryDTO | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [showFirstTimeFlow, setShowFirstTimeFlow] = useState(false);

  const loadDashboardData = useCallback(async () => {
    if (!workspace) return;
    setLoadingAnalytics(true);
    try {
      const storageKey = `bitly_onboarded_${workspace.id}`;
      const alreadyOnboarded =
        typeof window !== 'undefined' && window.localStorage.getItem(storageKey) === '1';

      const [campaignsRes, analyticsRes, linksRes] = await Promise.all([
        apiClient.listCampaigns(),
        apiClient.getAnalytics({ window: windowRange }),
        alreadyOnboarded ? Promise.resolve(null) : apiClient.listLinks(),
      ]);
      setCampaigns(campaignsRes.campaigns);
      setAnalytics(analyticsRes);

      if (!alreadyOnboarded && linksRes && linksRes.links.length === 0) {
        setShowFirstTimeFlow(true);
      } else {
        setShowFirstTimeFlow(false);
      }
    } catch {
      // Non-fatal on initial load; individual panels show defaults
    } finally {
      setLoadingAnalytics(false);
    }
  }, [workspace, windowRange]);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  useEffect(() => {
    const onLinksUpdated = () => {
      void loadDashboardData();
    };
    window.addEventListener('workspace:links-updated', onLinksUpdated);
    return () => window.removeEventListener('workspace:links-updated', onLinksUpdated);
  }, [loadDashboardData]);

  const handleDismissOnboarding = () => {
    if (workspace && typeof window !== 'undefined') {
      window.localStorage.setItem(`bitly_onboarded_${workspace.id}`, '1');
    }
    setShowFirstTimeFlow(false);
    void loadDashboardData();
  };

  if (showFirstTimeFlow) {
    return (
      <div className="-mx-3 -my-6 sm:-mx-6">
        <FirstLinkStudio onDismiss={handleDismissOnboarding} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <QuickCreateCard
        campaigns={campaigns}
        onLinkCreated={() => {
          void loadDashboardData();
        }}
      />
      <AnalyticsOverviewCard
        analytics={analytics}
        windowRange={windowRange}
        onWindowChange={setWindowRange}
        loading={loadingAnalytics}
      />
    </div>
  );
}
