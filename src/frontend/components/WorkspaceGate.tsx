'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, KeyRound, PlusCircle } from 'lucide-react';
import {
  LOST_WORKSPACE_WARNING,
  WORKSPACE_NAME_MAX_LENGTH,
  WORKSPACE_NAME_MIN_LENGTH,
} from '@/shared/constants';
import { normalizeWorkspaceName, workspaceNameInputSchema } from '@/shared/validation';
import { ApiClientError } from '@/frontend/lib/api-client';
import { useWorkspace } from '@/frontend/hooks/use-workspace';
import { WorkspaceWarningBanner } from '@/frontend/components/WorkspaceWarningBanner';
import { BitlyShortenDiagram, BitlyWordmark } from '@/frontend/components/BitlyIllustration';

export function WorkspaceGate() {
  const { createWorkspace, enterWorkspace, warning } = useWorkspace();
  const [mode, setMode] = useState<'create' | 'enter'>('create');
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const normalizedSlug = useMemo(() => normalizeWorkspaceName(name), [name]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = workspaceNameInputSchema.safeParse({ name });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Please enter a valid workspace name.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'create') {
        await createWorkspace(name.trim());
      } else {
        await enterWorkspace(name.trim());
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 409) {
          setErrorMsg(
            `Workspace "${name.trim()}" is already taken. Choose another unique name or switch to "Enter Workspace".`,
          );
        } else if (err.status === 404) {
          setErrorMsg(
            `No workspace found matching "${name.trim()}". Check the exact workspace name or create a new one.`,
          );
        } else if (err.status === 429) {
          setErrorMsg('Too many attempts. Please wait a moment and try again.');
        } else {
          setErrorMsg(err.message);
        }
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Something went wrong.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen w-full grid-cols-1 bg-white lg:grid-cols-[1.15fr_0.85fr]">
      {/* Left Form Column */}
      <div className="flex flex-col justify-between px-6 py-7 sm:px-12 lg:px-16">
        <div className="flex items-center justify-between gap-4">
          <BitlyWordmark />
          <div className="flex items-center gap-3 text-sm font-semibold">
            <Link href="/login" className="text-slate-600 transition hover:text-[#0B1736]">
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1736] transition hover:bg-slate-50"
            >
              Sign up
            </Link>
          </div>
        </div>

        <div className="mx-auto my-8 w-full max-w-md space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0B1736] sm:text-[28px]">
              Bitly-Style Link &amp; Campaign Studio
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Create a unique workspace or enter an existing one by name to manage short links, QR
              codes, campaigns, link-in-bio pages, and privacy-safe analytics.
            </p>
          </div>

          {/* Segmented Mode Pill */}
          <div
            role="tablist"
            aria-label="Workspace access mode"
            className="grid grid-cols-2 rounded-full border border-[#E2E7F0] bg-[#F4F6FA] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'create'}
              onClick={() => {
                setMode('create');
                setErrorMsg(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-full px-3 py-2 text-sm font-semibold transition ${
                mode === 'create'
                  ? 'bg-white text-[#0B1736] shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1736]'
              }`}
            >
              <PlusCircle className="h-4 w-4 text-[#2A5BD7]" />
              <span>Create Workspace</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'enter'}
              onClick={() => {
                setMode('enter');
                setErrorMsg(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-full px-3 py-2 text-sm font-semibold transition ${
                mode === 'enter'
                  ? 'bg-white text-[#0B1736] shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1736]'
              }`}
            >
              <KeyRound className="h-4 w-4 text-[#2A5BD7]" />
              <span>Enter Workspace</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="workspace-name-input"
                className="block text-sm font-semibold text-[#0B1736]"
              >
                {mode === 'create' ? 'Choose a unique workspace name' : 'Enter your workspace name'}
              </label>
              <p className="mt-0.5 text-xs text-slate-500">
                {WORKSPACE_NAME_MIN_LENGTH}–{WORKSPACE_NAME_MAX_LENGTH} characters (letters,
                numbers, spaces, or hyphens).
              </p>
              <input
                id="workspace-name-input"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder={mode === 'create' ? 'e.g. acme-growth-2026' : 'Your workspace name'}
                autoComplete="off"
                maxLength={WORKSPACE_NAME_MAX_LENGTH}
                required
                className="mt-2 w-full rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0B1736] placeholder-slate-400 transition focus:border-[#2A5BD7] focus:outline-none focus:ring-2 focus:ring-[#2A5BD7]/15"
              />
              {name.trim().length > 0 && (
                <p className="mt-1.5 text-xs text-slate-500">
                  Workspace ID:{' '}
                  <span className="rounded bg-[#F4F6FA] px-1.5 py-0.5 font-mono text-slate-700">
                    {normalizedSlug || '—'}
                  </span>
                </p>
              )}
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800"
              >
                {errorMsg}
              </div>
            )}

            {/* Prominent Lost-Name Warning */}
            <WorkspaceWarningBanner warning={warning || LOST_WORKSPACE_WARNING} />

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-[#2A5BD7] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1E46B3] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <span>{mode === 'create' ? 'Creating workspace...' : 'Entering workspace...'}</span>
              ) : (
                <>
                  <span>
                    {mode === 'create' ? 'Create & Open Workspace' : 'Enter Workspace'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>

        <p className="text-xs text-slate-400">
          No account registration needed · Privacy-safe analytics (no raw IPs stored)
        </p>
      </div>

      {/* Right Warm Stone Illustration Panel */}
      <div className="hidden border-l border-[#EAE5DA] lg:block">
        <BitlyShortenDiagram />
      </div>
    </div>
  );
}
