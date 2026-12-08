'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/frontend/components/AppShell';
import { FirstLinkStudio } from '@/frontend/components/FirstLinkStudio';
import { HomeDashboard } from '@/frontend/components/HomeDashboard';
import { useWorkspace } from '@/frontend/hooks/use-workspace';
import { apiClient } from '@/frontend/lib/api-client';
import { subscribeAuthState, type AuthUser } from '@/frontend/lib/firebase-auth';

export default function DashboardPage() {
  const router = useRouter();
  const { workspace, isLoading, ensureWorkspace } = useWorkspace();
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [provisioning, setProvisioning] = useState(false);
  const [checkingLinks, setCheckingLinks] = useState(true);
  const [showFullPageFirstLink, setShowFullPageFirstLink] = useState(false);

  useEffect(() => {
    const unsub = subscribeAuthState((user) => {
      setAuthUser(user);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authLoading && !authUser) {
      router.replace('/login');
    }
  }, [authLoading, authUser, router]);

  useEffect(() => {
    if (!authLoading && authUser && !isLoading && !workspace && !provisioning) {
      setProvisioning(true);
      void ensureWorkspace(authUser.uid).finally(() => setProvisioning(false));
    }
  }, [authLoading, authUser, isLoading, workspace, provisioning, ensureWorkspace]);

  const checkOnboarding = useCallback(async () => {
    if (!workspace) return;
    const storageKey = `bitly_onboarded_${workspace.id}`;
    const alreadyOnboarded =
      typeof window !== 'undefined' && window.localStorage.getItem(storageKey) === '1';

    if (alreadyOnboarded) {
      setShowFullPageFirstLink(false);
      setCheckingLinks(false);
      return;
    }

    try {
      const res = await apiClient.listLinks();
      setShowFullPageFirstLink(res.links.length === 0);
    } catch {
      setShowFullPageFirstLink(false);
    } finally {
      setCheckingLinks(false);
    }
  }, [workspace]);

  useEffect(() => {
    if (workspace) {
      void checkOnboarding();
    }
  }, [workspace, checkOnboarding]);

  const handleDismiss = () => {
    if (workspace && typeof window !== 'undefined') {
      window.localStorage.setItem(`bitly_onboarded_${workspace.id}`, '1');
    }
    setShowFullPageFirstLink(false);
  };

  if (authLoading || isLoading || !authUser || !workspace || checkingLinks) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#FAFAFA]">
        <div className="flex flex-col items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="Loading"
            className="h-11 w-11 animate-pulse rounded-xl object-contain"
          />
          <p className="text-sm font-medium text-neutral-600">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  if (showFullPageFirstLink) {
    return <FirstLinkStudio onDismiss={handleDismiss} />;
  }

  return (
    <AppShell>
      <HomeDashboard />
    </AppShell>
  );
}
