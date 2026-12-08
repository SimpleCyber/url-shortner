'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Check, Copy, ShieldCheck } from 'lucide-react';
import { LOST_WORKSPACE_WARNING } from '@/shared/constants';
import { subscribeAuthState, type AuthUser } from '@/frontend/lib/firebase-auth';

interface WorkspaceWarningBannerProps {
  workspaceName?: string;
  normalizedName?: string;
  warning?: string;
  compact?: boolean;
}

export function WorkspaceWarningBanner({
  workspaceName,
  normalizedName,
  warning = LOST_WORKSPACE_WARNING,
  compact = false,
}: WorkspaceWarningBannerProps) {
  const [copied, setCopied] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    const unsub = subscribeAuthState(setAuthUser);
    return () => unsub();
  }, []);

  const handleCopy = async () => {
    if (!workspaceName) return;
    try {
      await navigator.clipboard.writeText(workspaceName);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  if (authUser && workspaceName) {
    return (
      <div
        role="status"
        data-testid="workspace-warning-banner"
        className={`rounded-lg border border-emerald-200 bg-emerald-50/80 text-emerald-950 ${
          compact ? 'px-3 py-2 text-xs' : 'p-4 text-sm'
        }`}
      >
        <div className="flex items-start gap-2.5">
          <ShieldCheck
            className={`shrink-0 text-emerald-600 ${compact ? 'mt-0.5 h-4 w-4' : 'mt-0.5 h-5 w-5'}`}
          />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">
                Workspace: <span className="break-all">{workspaceName}</span>
              </span>
              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-medium text-emerald-800">
                Signed in as {authUser.email || authUser.displayName}
              </span>
            </div>
            <p className="text-xs text-emerald-800">
              Your session is authenticated. Keep your workspace name handy to switch devices anytime.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      data-testid="workspace-warning-banner"
      className={`rounded-lg border border-amber-200 bg-amber-50/90 text-amber-950 ${
        compact ? 'px-3 py-2 text-xs' : 'p-4 text-sm'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle
          className={`shrink-0 text-amber-600 ${compact ? 'mt-0.5 h-4 w-4' : 'mt-0.5 h-5 w-5'}`}
        />
        <div className="min-w-0 flex-1 space-y-1.5">
          {workspaceName && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-amber-950">
                Workspace: <span className="break-all">{workspaceName}</span>
              </span>
              {normalizedName && normalizedName !== workspaceName.toLowerCase() && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[11px] text-amber-900">
                  {normalizedName}
                </span>
              )}
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2 py-0.5 text-xs font-medium text-amber-900 transition hover:bg-amber-100"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy name
                  </>
                )}
              </button>
            </div>
          )}
          <p className="leading-relaxed text-amber-900">{warning}</p>
          {!authUser && (
            <p className="text-xs">
              <Link href="/login" className="font-semibold text-[#2A5BD7] hover:underline">
                Sign in with Google or Email &rarr;
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
