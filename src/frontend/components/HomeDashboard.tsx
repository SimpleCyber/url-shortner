'use client';

import React, { useCallback, useEffect, useState } from 'react';
import type { CampaignDTO } from '@/shared/types';
import { apiClient } from '@/frontend/lib/api-client';
import { useWorkspace } from '@/frontend/hooks/use-workspace';
import { QuickCreateCard } from '@/frontend/components/QuickCreateCard';

export function HomeDashboard() {
  const { workspace } = useWorkspace();
  const [campaigns, setCampaigns] = useState<CampaignDTO[]>([]);

  const loadDashboardData = useCallback(async () => {
    if (!workspace) return;
    try {
      const campaignsRes = await apiClient.listCampaigns();
      setCampaigns(campaignsRes.campaigns);
    } catch {
      // Non-fatal on initial load
    }
  }, [workspace]);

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

  return (
    <div className="space-y-6">
      <QuickCreateCard
        campaigns={campaigns}
        onLinkCreated={() => {
          void loadDashboardData();
        }}
      />
    </div>
  );
}
