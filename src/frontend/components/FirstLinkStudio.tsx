'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Link2,
  QrCode,
} from 'lucide-react';
import type { LinkDTO } from '@/shared/types';
import { DEFAULT_QR_CONFIG } from '@/shared/constants';
import { isValidQrTarget, normalizeDestinationUrl } from '@/shared/validation';
import { apiClient, ApiClientError, formatShortUrl } from '@/frontend/lib/api-client';
import { useWorkspace } from '@/frontend/hooks/use-workspace';
import { BitlyShortenDiagram, BitlyWordmark } from '@/frontend/components/BitlyIllustration';
import { PageNotFound404 } from '@/frontend/components/PageNotFound404';
import { SiteFavicon } from '@/frontend/components/SiteFavicon';
import { subscribeAuthState, type AuthUser } from '@/frontend/lib/firebase-auth';

interface FirstLinkStudioProps {
  onDismiss?: () => void;
}

export function FirstLinkStudio({ onDismiss }: FirstLinkStudioProps = {}) {
  const router = useRouter();
  const { workspace, isLoading, ensureWorkspace } = useWorkspace();
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [provisioning, setProvisioning] = useState(false);

  const [tab, setTab] = useState<'link' | 'qr'>('link');
  const [destinationUrl, setDestinationUrl] = useState('');
  const [customAlias, setCustomAlias] = useState('');
  const [showOptions, setShowOptions] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdLink, setCreatedLink] = useState<LinkDTO | null>(null);
  const [copied, setCopied] = useState(false);

  const [qrTarget, setQrTarget] = useState('');
  const [qrGenerated, setQrGenerated] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeAuthState((user) => {
      setAuthUser(user);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authLoading && authUser && !isLoading && !workspace && !provisioning) {
      setProvisioning(true);
      void ensureWorkspace(authUser.uid).finally(() => setProvisioning(false));
    }
  }, [authLoading, authUser, isLoading, workspace, provisioning, ensureWorkspace]);

  if (!authLoading && !authUser) {
    return <PageNotFound404 backHref="/" />;
  }

  if (authLoading || isLoading || !workspace) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-3">
          <BitlyWordmark compact />
          <p className="text-sm font-medium text-slate-500">Loading workspace...</p>
        </div>
      </div>
    );
  }

  const canSubmit =
    tab === 'link' ? destinationUrl.trim().length > 0 : qrTarget.trim().length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (tab === 'qr') {
      const trimmed = qrTarget.trim();
      if (!trimmed || !isValidQrTarget(trimmed)) {
        setErrorMsg('Enter a valid http(s) URL or short link alias (3–40 characters).');
        return;
      }
      setQrGenerated(trimmed);
      return;
    }

    const trimmedUrl = normalizeDestinationUrl(destinationUrl);
    if (!trimmedUrl) {
      setErrorMsg('Please enter a destination URL.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.createLink({
        destinationUrl: trimmedUrl,
        ...(customAlias.trim() ? { customAlias: customAlias.trim() } : {}),
        qrEnabled: true,
      });
      setCreatedLink(res.link);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to create short link.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async (shortPath: string) => {
    try {
      await navigator.clipboard.writeText(formatShortUrl(shortPath));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="grid min-h-screen w-full grid-cols-1 bg-white lg:grid-cols-[1.22fr_0.78fr]">
      {/* Left Onboarding Form + Sticky Footer */}
      <div className="flex min-h-screen flex-col justify-between">
        <div className="px-6 pt-6 sm:px-10">
          <Link href="/dashboard" aria-label="Back to dashboard">
            <BitlyWordmark />
          </Link>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-6 py-10 sm:px-10"
        >
          <h1 className="text-2xl font-bold tracking-tight text-[#0B1736] sm:text-[30px]">
            Let&apos;s create your first short link
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Get more clicks with a link that&apos;s easy to share.
          </p>

          {/* Pill Toggle */}
          <div
            role="tablist"
            aria-label="Creation mode"
            className="mt-7 grid w-full grid-cols-2 rounded-full border border-[#E5E7EB] bg-[#F4F6FA] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'link'}
              onClick={() => {
                setTab('link');
                setErrorMsg(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-full py-2 text-sm font-semibold transition ${
                tab === 'link'
                  ? 'bg-white text-[#0B1736] shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1736]'
              }`}
            >
              <Link2 className="h-4 w-4" />
              <span>Short link</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'qr'}
              onClick={() => {
                setTab('qr');
                setErrorMsg(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-full py-2 text-sm font-semibold transition ${
                tab === 'qr'
                  ? 'bg-white text-[#0B1736] shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1736]'
              }`}
            >
              <QrCode className="h-4 w-4" />
              <span>QR Code</span>
            </button>
          </div>

          {/* Input Field */}
          <div className="mt-6">
            {tab === 'link' ? (
              <>
                <label
                  htmlFor="first-link-url"
                  className="block text-sm font-semibold text-[#0B1736]"
                >
                  Enter your destination URL
                </label>
                <div className="mt-2 flex items-center gap-2.5 rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2.5 focus-within:border-[#2A5BD7] focus-within:ring-2 focus-within:ring-[#2A5BD7]/15">
                  <SiteFavicon url={destinationUrl} className="h-4 w-4" />
                  <input
                    id="first-link-url"
                    type="text"
                    inputMode="url"
                    value={destinationUrl}
                    onChange={(e) => {
                      setDestinationUrl(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="https://example.com/my-long-url or flejet.in"
                    className="w-full bg-transparent text-sm text-[#0B1736] placeholder-slate-400 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setShowOptions((p) => !p)}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#2A5BD7] hover:text-[#1E46B3]"
                >
                  <span>{showOptions ? 'Hide custom alias' : 'Add a custom back-half'}</span>
                  {showOptions ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>

                {showOptions && (
                  <div className="mt-2">
                    <input
                      type="text"
                      value={customAlias}
                      onChange={(e) => setCustomAlias(e.target.value)}
                      placeholder="custom-back-half (optional)"
                      className="w-full rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0B1736] placeholder-slate-400 focus:border-[#2A5BD7] focus:outline-none"
                    />
                  </div>
                )}
              </>
            ) : (
              <>
                <label
                  htmlFor="first-qr-target"
                  className="block text-sm font-semibold text-[#0B1736]"
                >
                  Enter your destination URL or alias
                </label>
                <input
                  id="first-qr-target"
                  type="text"
                  value={qrTarget}
                  onChange={(e) => {
                    setQrTarget(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="https://example.com/my-long-url"
                  className="mt-2 w-full rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0B1736] placeholder-slate-400 transition focus:border-[#2A5BD7] focus:outline-none focus:ring-2 focus:ring-[#2A5BD7]/15"
                />
              </>
            )}
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800"
            >
              {errorMsg}
            </div>
          )}

          {createdLink && (
            <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                Your first short link is live
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-[#0B1736]">
                {formatShortUrl(createdLink.shortPath)}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(createdLink.shortPath)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy link
                    </>
                  )}
                </button>
                <a
                  href={createdLink.shortPath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Test redirect
                </a>
                <button
                  type="button"
                  onClick={() => {
                    if (onDismiss) {
                      onDismiss();
                    } else {
                      router.push('/dashboard');
                    }
                  }}
                  className="inline-flex items-center rounded-md bg-[#2A5BD7] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E46B3]"
                >
                  Open dashboard
                </button>
              </div>
            </div>
          )}

          {qrGenerated && tab === 'qr' && (
            <div className="mt-5 flex items-center gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={apiClient.buildQrUrl({
                  target: qrGenerated,
                  fg: DEFAULT_QR_CONFIG.fgColor,
                  bg: DEFAULT_QR_CONFIG.bgColor,
                  format: 'svg',
                  size: 160,
                })}
                alt="First QR code"
                className="h-24 w-24 rounded border border-slate-200 bg-white p-1"
              />
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#0B1736]">QR Code ready</p>
                <a
                  href={apiClient.buildQrUrl({
                    target: qrGenerated,
                    format: 'png',
                    download: true,
                  })}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download PNG
                </a>
              </div>
            </div>
          )}

          {/* Bottom Sticky Bar */}
          <div className="mt-10 flex items-center justify-between border-t border-[#E5E7EB] pt-5">
            <button
              type="button"
              onClick={() => {
                if (onDismiss) {
                  onDismiss();
                } else {
                  router.push('/dashboard');
                }
              }}
              className="rounded-md border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0B1736] transition hover:bg-slate-50"
            >
              Not right now
            </button>
            <button
              type="submit"
              disabled={!canSubmit || submitting}
              className={`rounded-md px-5 py-2 text-sm font-semibold transition ${
                canSubmit && !submitting
                  ? 'bg-[#111111] text-white hover:bg-[#262626]'
                  : 'cursor-not-allowed bg-[#D8DEE6] text-white'
              }`}
            >
              {submitting
                ? 'Creating...'
                : tab === 'link'
                  ? 'Create my link'
                  : 'Create my QR Code'}
            </button>
          </div>
        </form>
      </div>

      {/* Right Warm Stone Illustration Panel */}
      <div className="hidden border-l border-[#EAE5DA] lg:block">
        <BitlyShortenDiagram />
      </div>
    </div>
  );
}
