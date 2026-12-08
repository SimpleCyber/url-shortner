'use client';

import React, { useState } from 'react';
import { Check, Copy, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { useWorkspace } from '@/frontend/hooks/use-workspace';
import { WorkspaceWarningBanner } from '@/frontend/components/WorkspaceWarningBanner';

export function SettingsView() {
  const { workspace, warning, leaveWorkspace } = useWorkspace();
  const [copied, setCopied] = useState(false);

  if (!workspace) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(workspace.name);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Workspace Settings
        </h1>
        <p className="text-sm text-slate-600">
          Manage your workspace identity, access warning, and privacy safeguards.
        </p>
      </div>

      {/* Workspace Identity Card */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Active Workspace Name
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">{workspace.name}</h2>
            <p className="mt-0.5 font-mono text-xs text-slate-500">
              Normalized ID: {workspace.normalizedName}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" />
                  Copied Name
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy Workspace Name
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => void leaveWorkspace()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <LogOut className="h-4 w-4" />
              Leave / Switch Workspace
            </button>
          </div>
        </div>

        <WorkspaceWarningBanner
          workspaceName={workspace.name}
          normalizedName={workspace.normalizedName}
          warning={warning}
        />
      </section>

      {/* Privacy & Security Overview */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900">Privacy-Safe Telemetry</h3>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Visitor analytics capture timestamp, sanitized referrer hostname, device, OS,
            browser, UTM parameters, coarse country header, and a one-way HMAC-SHA256 IP hash.
            Raw visitor IP addresses are never persisted in Firestore or returned by any API.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-[#2A5BD7]" />
            <h3 className="text-base font-bold text-slate-900">Security Controls</h3>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Workspace sessions use HttpOnly HMAC-SHA256 signed cookies. Password-protected
            short links hash secrets with salted scrypt and enforce sliding-window rate limits
            on unlock attempts.
          </p>
        </div>
      </section>
    </div>
  );
}
