'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, Lock } from 'lucide-react';
import type { UtmParams } from '@/shared/types';
import { apiClient, ApiClientError } from '@/frontend/lib/api-client';

export function UnlockLinkView({ alias }: { alias: string }) {
  const searchParams = useSearchParams();
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const utm = useMemo<UtmParams | undefined>(() => {
    const source = searchParams.get('utm_source')?.trim();
    const medium = searchParams.get('utm_medium')?.trim();
    const campaign = searchParams.get('utm_campaign')?.trim();
    const term = searchParams.get('utm_term')?.trim();
    const content = searchParams.get('utm_content')?.trim();
    if (!source && !medium && !campaign && !term && !content) {
      return undefined;
    }
    return {
      ...(source ? { source } : {}),
      ...(medium ? { medium } : {}),
      ...(campaign ? { campaign } : {}),
      ...(term ? { term } : {}),
      ...(content ? { content } : {}),
    };
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!password) {
      setErrorMsg('Please enter the password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.unlockLink({
        alias,
        password,
        ...(utm ? { utm } : {}),
      });
      window.location.assign(res.destinationUrl);
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 401) {
          setErrorMsg('Incorrect password. Please try again.');
        } else if (err.status === 410) {
          setErrorMsg('This short link has expired or been deactivated.');
        } else if (err.status === 429) {
          setErrorMsg('Too many unlock attempts. Please wait a minute and try again.');
        } else if (err.status === 404) {
          setErrorMsg('Short link not found.');
        } else {
          setErrorMsg(err.message);
        }
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to unlock link.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F4F6FA] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF4FF] text-[#2A5BD7]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Protected Short Link</h1>
          <p className="mt-1 text-sm text-slate-600">
            Enter the password to continue to{' '}
            <span className="font-mono font-semibold text-slate-800">/r/{alias}</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="unlock-password-input"
              className="block text-xs font-semibold text-slate-700"
            >
              Link Password
            </label>
            <input
              id="unlock-password-input"
              type="password"
              required
              autoFocus
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="Enter password"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 focus:border-[#2A5BD7] focus:outline-none focus:ring-2 focus:ring-[#2A5BD7]/20"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-800"
            >
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2A5BD7] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#1E46B3] disabled:opacity-60"
          >
            <span>{submitting ? 'Verifying...' : 'Unlock & Continue'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-5 text-center">
          <Link href="/" className="text-xs font-medium text-slate-500 hover:text-slate-800">
            Return to Bitly Studio
          </Link>
        </div>
      </div>
    </div>
  );
}
