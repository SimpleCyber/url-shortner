'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, LogOut, ShieldCheck, User } from 'lucide-react';
import { isAdminEmail } from '@/shared/admin';
import { useWorkspace } from '@/frontend/hooks/use-workspace';
import { signOutAuth, subscribeAuthState, type AuthUser } from '@/frontend/lib/firebase-auth';

export function SettingsView() {
  const router = useRouter();
  const { leaveWorkspace } = useWorkspace();
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    const unsub = subscribeAuthState(setAuthUser);
    return () => unsub();
  }, []);

  const handleSignOut = async () => {
    await signOutAuth();
    await leaveWorkspace();
    router.replace('/');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Account &amp; Privacy Settings
        </h1>
        <p className="text-sm text-slate-600">
          Manage your account session and review privacy safeguards.
        </p>
      </div>

      {/* Account Card */}
      <section className="space-y-4 rounded-xl border border-[#DBE0EB] bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#111111] text-sm font-bold text-white">
              <User className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  {authUser?.displayName || 'Signed-in Account'}
                </h2>
                {isAdminEmail(authUser?.email) && (
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                    Admin
                  </span>
                )}
              </div>
              {authUser?.email && (
                <p className="text-xs text-slate-500">{authUser.email}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-1.5 self-start rounded-md bg-[#111111] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#262626] sm:self-auto"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </section>

      {/* Privacy & Security Overview */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[#DBE0EB] bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900">Privacy-Safe Telemetry</h3>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Visitor analytics capture timestamp, sanitized referrer hostname, device, OS,
            browser, UTM parameters, coarse country header, and a one-way HMAC-SHA256 IP hash.
            Raw visitor IP addresses are never persisted or returned by any API.
          </p>
        </div>

        <div className="rounded-xl border border-[#DBE0EB] bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-[#2A5BD7]" />
            <h3 className="text-base font-bold text-slate-900">Link Security Controls</h3>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Short links support scrypt password protection, automatic expiration timestamps (410
            Gone), enable/disable toggles, and server-side rate limiting on unlock attempts.
          </p>
        </div>
      </section>
    </div>
  );
}
