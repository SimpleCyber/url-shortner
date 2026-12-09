'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Layers,
  Link2,
  Lock,
  QrCode,
  SlidersHorizontal,
  Sparkles,
  Tag,
} from 'lucide-react';
import type { CampaignDTO, LinkDTO } from '@/shared/types';
import { CreatingMascotLabel } from '@/frontend/components/AnimatedLogoMascot';
import { DEFAULT_QR_CONFIG } from '@/shared/constants';
import { isValidQrTarget, normalizeDestinationUrl } from '@/shared/validation';
import { apiClient, ApiClientError, formatShortUrl } from '@/frontend/lib/api-client';
import { BulkCreateModal } from '@/frontend/components/BulkCreateModal';
import { SiteFavicon } from '@/frontend/components/SiteFavicon';

interface QuickCreateCardProps {
  campaigns: CampaignDTO[];
  onLinkCreated?: (link: LinkDTO) => void;
}

export function QuickCreateCard({ campaigns, onLinkCreated }: QuickCreateCardProps) {
  const [tab, setTab] = useState<'link' | 'qr'>('link');

  // Short link form state
  const [destinationUrl, setDestinationUrl] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [customAlias, setCustomAlias] = useState('');
  const [title, setTitle] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [password, setPassword] = useState('');
  const [campaignId, setCampaignId] = useState('');
  const [utmSource, setUtmSource] = useState('');
  const [utmMedium, setUtmMedium] = useState('');
  const [utmCampaign, setUtmCampaign] = useState('');
  const [qrEnabled, setQrEnabled] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdLink, setCreatedLink] = useState<LinkDTO | null>(null);
  const [copied, setCopied] = useState(false);

  // Quick QR tab state
  const [qrTarget, setQrTarget] = useState('');
  const [qrFg, setQrFg] = useState<string>(DEFAULT_QR_CONFIG.fgColor);
  const [qrBg, setQrBg] = useState<string>(DEFAULT_QR_CONFIG.bgColor);
  const [qrGeneratedTarget, setQrGeneratedTarget] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);

  // Bulk modal state
  const [bulkOpen, setBulkOpen] = useState(false);

  const handleCreateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setCreatedLink(null);

    const trimmedUrl = normalizeDestinationUrl(destinationUrl);
    if (!trimmedUrl) {
      setErrorMsg('Please enter a destination URL.');
      return;
    }

    const utmDefaults =
      utmSource.trim() || utmMedium.trim() || utmCampaign.trim()
        ? {
            ...(utmSource.trim() ? { source: utmSource.trim() } : {}),
            ...(utmMedium.trim() ? { medium: utmMedium.trim() } : {}),
            ...(utmCampaign.trim() ? { campaign: utmCampaign.trim() } : {}),
          }
        : undefined;

    setSubmitting(true);
    try {
      const res = await apiClient.createLink({
        destinationUrl: trimmedUrl,
        ...(customAlias.trim() ? { customAlias: customAlias.trim() } : {}),
        ...(title.trim() ? { title: title.trim() } : {}),
        ...(campaignId ? { campaignId } : {}),
        ...(utmDefaults ? { utmDefaults } : {}),
        ...(expiresAt ? { expiresAt: new Date(expiresAt).toISOString() } : {}),
        ...(password ? { password } : {}),
        qrEnabled,
      });

      setCreatedLink(res.link);
      setDestinationUrl('');
      setCustomAlias('');
      setTitle('');
      setExpiresAt('');
      setPassword('');
      setUtmSource('');
      setUtmMedium('');
      setUtmCampaign('');
      if (onLinkCreated) {
        onLinkCreated(res.link);
      }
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

  const handleGenerateQr = (e: React.FormEvent) => {
    e.preventDefault();
    setQrError(null);
    const trimmed = qrTarget.trim();
    if (!trimmed || !isValidQrTarget(trimmed)) {
      setQrGeneratedTarget(null);
      setQrError(
        'Please enter a valid http(s) URL or non-reserved short link alias (3–40 characters).',
      );
      return;
    }
    setQrGeneratedTarget(trimmed);
  };

  const handleCopyShortUrl = async (shortPath: string) => {
    try {
      await navigator.clipboard.writeText(formatShortUrl(shortPath));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const openShortcut = (focusSection: 'alias' | 'utm') => {
    setTab('link');
    if (focusSection === 'alias') {
      window.setTimeout(() => document.getElementById('quick-custom-alias')?.focus(), 50);
    } else {
      setShowAdvanced(true);
      window.setTimeout(() => document.getElementById('quick-campaign-select')?.focus(), 50);
    }
  };

  return (
    <section className="pt-2">
      {/* Centered Hero Heading (Bitly style) */}
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight text-[#0B1736] sm:text-[28px]">
          What do you want to create?
        </h1>
        <span className="sr-only">
          {tab === 'link' ? 'Quick create: Short link' : 'Quick create: QR Code'}
        </span>
      </div>

      {/* Centered Pill Switcher */}
      <div className="mt-4 flex justify-center">
        <div role="tablist" aria-label="Quick create mode" className="inline-flex items-center gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'link'}
            onClick={() => setTab('link')}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition ${
              tab === 'link'
                ? 'border border-[#E2E7F0] bg-white text-[#0B1736] shadow-xs'
                : 'text-slate-600 hover:text-[#0B1736]'
            }`}
          >
            <Link2 className="h-4 w-4 text-[#0B1736]" />
            <span>Short link</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'qr'}
            onClick={() => setTab('qr')}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition ${
              tab === 'qr'
                ? 'border border-[#E2E7F0] bg-white text-[#0B1736] shadow-xs'
                : 'text-slate-600 hover:text-[#0B1736]'
            }`}
          >
            <QrCode className="h-4 w-4 text-[#0B1736]" />
            <span>QR Code</span>
          </button>
        </div>
      </div>

      {/* Centered Unified Creation Card */}
      <div className="mx-auto mt-5 w-full max-w-[640px] overflow-hidden rounded-xl border border-[#E2E7F0] bg-white shadow-xs">
        {tab === 'link' ? (
          <form onSubmit={handleCreateLink}>
            {/* Row 1: Destination URL */}
            <div className="flex items-center gap-3 border-b border-[#F1F5F9] px-4 py-3.5 sm:px-5">
              <SiteFavicon url={destinationUrl} className="h-4 w-4" />
              <input
                id="quick-destination-url"
                type="text"
                inputMode="url"
                value={destinationUrl}
                onChange={(e) => {
                  setDestinationUrl(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Enter your long URL (e.g. flejet.in)..."
                aria-label="Enter your destination URL"
                required
                className="w-full bg-transparent text-sm text-[#0B1736] placeholder-slate-400 focus:outline-none"
              />
            </div>

            {/* Row 2: Domain / Back-half + Create CTA */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
              <div className="flex min-w-0 flex-1 items-center gap-1.5 text-sm text-slate-500">
                <Globe className="h-4 w-4 shrink-0 text-slate-500" />
                <span className="font-semibold text-[#0B1736]">/r/</span>
                <input
                  id="quick-custom-alias"
                  type="text"
                  value={customAlias}
                  onChange={(e) => setCustomAlias(e.target.value)}
                  placeholder="back-half (optional)"
                  aria-label="Custom alias (optional)"
                  className="min-w-0 flex-1 bg-transparent text-sm text-[#0B1736] placeholder-slate-400 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAdvanced((prev) => !prev)}
                  aria-label="Custom alias, password & UTM"
                  title="Custom alias, password & UTM"
                  className="inline-flex items-center gap-1 rounded-md border border-[#E2E7F0] bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-[#0B1736]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Options</span>
                  {showAdvanced ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className={`inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-semibold transition ${
                    destinationUrl.trim()
                      ? 'bg-[#111111] text-white hover:bg-[#262626]'
                      : 'bg-[#E2E8F0] text-slate-500 hover:bg-[#CBD5E1] hover:text-[#111111]'
                  } disabled:opacity-60`}
                >
                  {submitting ? (
                    <CreatingMascotLabel label="Creating" />
                  ) : (
                    'Create your short link'
                  )}
                </button>
              </div>
            </div>

            {/* Expandable Advanced Options */}
            {showAdvanced && (
              <div className="space-y-3 border-t border-[#F1F5F9] bg-[#FAFBFD] px-4 py-4 sm:px-5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="quick-link-title"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Title (optional)
                    </label>
                    <input
                      id="quick-link-title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Campaign Landing Page"
                      className="mt-1 w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm text-[#0B1736] placeholder-slate-400 focus:border-[#2A5BD7] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quick-campaign-select"
                      className="flex items-center gap-1 text-xs font-semibold text-slate-700"
                    >
                      <Tag className="h-3.5 w-3.5 text-slate-400" />
                      <span>Campaign (optional)</span>
                    </label>
                    <select
                      id="quick-campaign-select"
                      value={campaignId}
                      onChange={(e) => setCampaignId(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm text-[#0B1736] focus:border-[#2A5BD7] focus:outline-none"
                    >
                      <option value="">No campaign</option>
                      {campaigns.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="quick-expires-at"
                      className="flex items-center gap-1 text-xs font-semibold text-slate-700"
                    >
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      <span>Expiration date (optional)</span>
                    </label>
                    <input
                      id="quick-expires-at"
                      type="datetime-local"
                      value={expiresAt}
                      onChange={(e) => setExpiresAt(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm text-[#0B1736] focus:border-[#2A5BD7] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quick-password"
                      className="flex items-center gap-1 text-xs font-semibold text-slate-700"
                    >
                      <Lock className="h-3.5 w-3.5 text-slate-400" />
                      <span>Password protection (optional)</span>
                    </label>
                    <input
                      id="quick-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 4 characters"
                      className="mt-1 w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm text-[#0B1736] placeholder-slate-400 focus:border-[#2A5BD7] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block truncate text-[11px] font-semibold text-slate-600">
                      utm_source
                    </label>
                    <input
                      type="text"
                      value={utmSource}
                      onChange={(e) => setUtmSource(e.target.value)}
                      placeholder="social"
                      className="mt-1 w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0B1736] focus:border-[#2A5BD7] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block truncate text-[11px] font-semibold text-slate-600">
                      utm_medium
                    </label>
                    <input
                      type="text"
                      value={utmMedium}
                      onChange={(e) => setUtmMedium(e.target.value)}
                      placeholder="cpc"
                      className="mt-1 w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0B1736] focus:border-[#2A5BD7] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block truncate text-[11px] font-semibold text-slate-600">
                      utm_campaign
                    </label>
                    <input
                      type="text"
                      value={utmCampaign}
                      onChange={(e) => setUtmCampaign(e.target.value)}
                      placeholder="q2"
                      className="mt-1 w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0B1736] focus:border-[#2A5BD7] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="border-t border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 sm:px-5"
              >
                {errorMsg}
              </div>
            )}

            {createdLink && (
              <div
                data-testid="quick-created-result"
                className="border-t border-emerald-200 bg-emerald-50/70 px-4 py-3.5 sm:px-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                      Short link ready
                    </p>
                    <p className="mt-0.5 truncate font-mono text-sm font-bold text-[#0B1736]">
                      {formatShortUrl(createdLink.shortPath)}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {createdLink.destinationUrl}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyShortUrl(createdLink.shortPath)}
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
                          Copy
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
                      Visit
                    </a>
                  </div>
                </div>

                {createdLink.qrEnabled && (
                  <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-emerald-200/80 pt-3">
                    <img
                      src={apiClient.buildQrUrl({
                        target: createdLink.alias,
                        format: 'svg',
                        size: 160,
                      })}
                      alt={`QR code for ${createdLink.alias}`}
                      className="h-20 w-20 rounded-md border border-slate-200 bg-white p-1"
                    />
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={apiClient.buildQrUrl({
                          target: createdLink.alias,
                          format: 'svg',
                          download: true,
                        })}
                        className="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download SVG
                      </a>
                      <a
                        href={apiClient.buildQrUrl({
                          target: createdLink.alias,
                          format: 'png',
                          download: true,
                        })}
                        className="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download PNG
                      </a>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Bottom Mint-Cyan Promo/Option Strip (matching Bitly reference) */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#CCFBF1] bg-[#E8FAFC] px-4 py-2.5 text-xs text-[#0F5257] sm:px-5">
              <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={qrEnabled}
                  onChange={(e) => setQrEnabled(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-[#2A5BD7] focus:ring-[#2A5BD7]"
                />
                <span>Also create a QR Code for this link</span>
              </label>
              <Link
                href="/first-link"
                className="font-semibold text-[#0E7490] underline decoration-[#0E7490]/40 underline-offset-2 hover:text-[#0B1736]"
              >
                First-time guided flow &rarr;
              </Link>
            </div>
          </form>
        ) : (
          /* Quick QR Mode */
          <form onSubmit={handleGenerateQr} className="space-y-4 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#0B1736]">Quick QR Code</span>
              <Link
                href="/qr"
                className="text-xs font-semibold text-[#2A5BD7] hover:text-[#1E46B3]"
              >
                Open full QR Studio &rarr;
              </Link>
            </div>

            <div className="flex items-center gap-3 rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2.5">
              <QrCode className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                id="quick-qr-target"
                type="text"
                value={qrTarget}
                onChange={(e) => {
                  setQrTarget(e.target.value);
                  if (qrError) setQrError(null);
                }}
                placeholder="https://example.com/landing or spring-sale"
                aria-label="Enter destination URL or short link alias"
                required
                className="w-full bg-transparent text-sm text-[#0B1736] placeholder-slate-400 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <span>Foreground</span>
                <input
                  type="color"
                  value={qrFg}
                  onChange={(e) => setQrFg(e.target.value)}
                  className="h-8 w-10 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                />
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <span>Background</span>
                <input
                  type="color"
                  value={qrBg}
                  onChange={(e) => setQrBg(e.target.value)}
                  className="h-8 w-10 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                />
              </label>
              <button
                type="submit"
                className="ml-auto inline-flex items-center justify-center rounded-md bg-[#2A5BD7] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E46B3]"
              >
                Generate QR Code
              </button>
            </div>

            {qrError && (
              <div className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-800">
                {qrError}
              </div>
            )}

            {qrGeneratedTarget && (
              <div className="flex flex-wrap items-center gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <img
                  src={apiClient.buildQrUrl({
                    target: qrGeneratedTarget,
                    format: 'svg',
                    fg: qrFg,
                    bg: qrBg,
                    size: 256,
                  })}
                  alt="Generated QR code"
                  className="h-28 w-28 rounded-md border border-slate-200 bg-white p-1.5"
                />
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700">Download QR Code</p>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={apiClient.buildQrUrl({
                        target: qrGeneratedTarget,
                        format: 'svg',
                        fg: qrFg,
                        bg: qrBg,
                        size: 512,
                        download: true,
                      })}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Download className="h-3.5 w-3.5" />
                      SVG
                    </a>
                    <a
                      href={apiClient.buildQrUrl({
                        target: qrGeneratedTarget,
                        format: 'png',
                        fg: qrFg,
                        bg: qrBg,
                        size: 512,
                        download: true,
                      })}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Download className="h-3.5 w-3.5" />
                      PNG
                    </a>
                  </div>
                </div>
              </div>
            )}
          </form>
        )}
      </div>

      {/* Centered Horizontal Workflow Bar (matching Bitly reference) */}
      <div className="mx-auto mt-6 w-full max-w-[820px] rounded-lg border border-[#E2E7F0] bg-white px-4 py-2.5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <Sparkles className="h-4 w-4 shrink-0 text-[#2A5BD7]" />
            <span className="font-bold text-[#0B1736]">Simplify your workflow</span>
            <span className="hidden text-slate-500 md:inline">
              Explore smarter ways to create links.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openShortcut('alias')}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E7F0] bg-white px-3 py-1 text-xs font-medium text-[#0B1736] transition hover:bg-slate-50"
            >
              <Link2 className="h-3.5 w-3.5 text-[#2A5BD7]" />
              <span>Customize a link</span>
            </button>
            <button
              type="button"
              onClick={() => openShortcut('utm')}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E7F0] bg-white px-3 py-1 text-xs font-medium text-[#0B1736] transition hover:bg-slate-50"
            >
              <Tag className="h-3.5 w-3.5 text-amber-500" />
              <span>Add UTM &amp; Campaign</span>
            </button>
            <button
              type="button"
              onClick={() => setBulkOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E7F0] bg-white px-3 py-1 text-xs font-medium text-[#0B1736] transition hover:bg-slate-50"
            >
              <Layers className="h-3.5 w-3.5 text-[#2A5BD7]" />
              <span>Bulk create links</span>
            </button>
            <Link
              href="/bio"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#0D625C]"
            >
              <span>Build Link-in-Bio</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>

      <BulkCreateModal
        isOpen={bulkOpen}
        onClose={() => setBulkOpen(false)}
        campaigns={campaigns}
        onCreated={() => {
          if (onLinkCreated) {
            window.dispatchEvent(new CustomEvent('workspace:links-updated'));
          }
        }}
      />
    </section>
  );
}
