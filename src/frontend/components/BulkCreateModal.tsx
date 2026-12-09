'use client';

import React, { useState } from 'react';
import { Check, Copy, Layers, Upload, X } from 'lucide-react';
import type { BulkLinkItemInput, BulkLinkResultItem, CampaignDTO } from '@/shared/types';
import { BULK_MAX_ITEMS } from '@/shared/constants';
import { apiClient, ApiClientError, formatShortUrl } from '@/frontend/lib/api-client';

interface BulkCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  campaigns: CampaignDTO[];
  onCreated?: () => void;
}

function parseBulkLines(rawText: string): BulkLinkItemInput[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) return [];

  const items: BulkLinkItemInput[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    // Skip CSV header row if present
    if (
      i === 0 &&
      /^(url|destinationurl)\s*(,|$)/i.test(line.replace(/["']/g, ''))
    ) {
      continue;
    }

    if (line.includes(',')) {
      const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      const [url, customAlias, title, utmSource, utmMedium, utmCampaign] = cols;
      if (!url) continue;
      const utmDefaults =
        utmSource || utmMedium || utmCampaign
          ? {
              ...(utmSource ? { source: utmSource } : {}),
              ...(utmMedium ? { medium: utmMedium } : {}),
              ...(utmCampaign ? { campaign: utmCampaign } : {}),
            }
          : undefined;
      items.push({
        destinationUrl: url,
        ...(customAlias ? { customAlias } : {}),
        ...(title ? { title } : {}),
        ...(utmDefaults ? { utmDefaults } : {}),
      });
    } else {
      items.push({ destinationUrl: line });
    }
  }

  return items;
}

export function BulkCreateModal({
  isOpen,
  onClose,
  campaigns,
  onCreated,
}: BulkCreateModalProps) {
  const [rawInput, setRawInput] = useState('');
  const [sharedCampaignId, setSharedCampaignId] = useState('');
  const [sharedExpiresAt, setSharedExpiresAt] = useState('');
  const [utmSource, setUtmSource] = useState('');
  const [utmMedium, setUtmMedium] = useState('');
  const [utmCampaign, setUtmCampaign] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [results, setResults] = useState<BulkLinkResultItem[] | null>(null);
  const [summary, setSummary] = useState<{ createdCount: number; failedCount: number } | null>(
    null,
  );
  const [copiedAlias, setCopiedAlias] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setResults(null);
    setSummary(null);

    const parsedItems = parseBulkLines(rawInput);
    if (parsedItems.length === 0) {
      setErrorMsg('Please enter at least one URL or CSV row.');
      return;
    }
    if (parsedItems.length > BULK_MAX_ITEMS) {
      setErrorMsg(`Maximum ${BULK_MAX_ITEMS} links per bulk batch.`);
      return;
    }

    const sharedUtmDefaults =
      utmSource.trim() || utmMedium.trim() || utmCampaign.trim()
        ? {
            ...(utmSource.trim() ? { source: utmSource.trim() } : {}),
            ...(utmMedium.trim() ? { medium: utmMedium.trim() } : {}),
            ...(utmCampaign.trim() ? { campaign: utmCampaign.trim() } : {}),
          }
        : undefined;

    setSubmitting(true);
    try {
      const res = await apiClient.bulkCreateLinks({
        items: parsedItems,
        ...(sharedCampaignId ? { sharedCampaignId } : {}),
        ...(sharedUtmDefaults ? { sharedUtmDefaults } : {}),
        ...(sharedExpiresAt
          ? { sharedExpiresAt: new Date(sharedExpiresAt).toISOString() }
          : {}),
      });
      setResults(res.results);
      setSummary({ createdCount: res.createdCount, failedCount: res.failedCount });
      if (res.createdCount > 0 && onCreated) {
        onCreated();
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Bulk creation failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async (shortPath: string, alias: string) => {
    try {
      await navigator.clipboard.writeText(formatShortUrl(shortPath));
      setCopiedAlias(alias);
      window.setTimeout(() => setCopiedAlias(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-xl sm:max-h-[90vh] sm:rounded-2xl">
        {/* Mobile Drawer Handle */}
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-slate-300 sm:hidden" />
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#2A5BD7]">
              <Layers className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">Bulk Create Short Links</h2>
              <p className="text-xs text-slate-500">
                Paste one URL per line or CSV rows (up to {BULK_MAX_ITEMS} links).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bulk create modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-5">
          <div>
            <label htmlFor="bulk-urls-input" className="block text-sm font-semibold text-slate-800">
              URLs or CSV rows
            </label>
            <p className="mt-0.5 text-xs text-slate-500">
              Format: <code>https://example.com</code> or{' '}
              <code>url,customAlias,title,utm_source,utm_medium,utm_campaign</code>
            </p>
            <textarea
              id="bulk-urls-input"
              rows={6}
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder={`https://example.com/launch\nhttps://example.com/docs,product-docs,Product Docs,newsletter,email,spring`}
              className="mt-2 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-[#2A5BD7] focus:outline-none focus:ring-2 focus:ring-[#2A5BD7]/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Shared Campaign (optional)
              </label>
              <select
                value={sharedCampaignId}
                onChange={(e) => setSharedCampaignId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2A5BD7] focus:outline-none"
              >
                <option value="">No campaign</option>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Shared Expiration (optional)
              </label>
              <input
                type="datetime-local"
                value={sharedExpiresAt}
                onChange={(e) => setSharedExpiresAt(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#2A5BD7] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">utm_source</label>
              <input
                type="text"
                value={utmSource}
                onChange={(e) => setUtmSource(e.target.value)}
                placeholder="newsletter"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#2A5BD7] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">utm_medium</label>
              <input
                type="text"
                value={utmMedium}
                onChange={(e) => setUtmMedium(e.target.value)}
                placeholder="email"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#2A5BD7] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">utm_campaign</label>
              <input
                type="text"
                value={utmCampaign}
                onChange={(e) => setUtmCampaign(e.target.value)}
                placeholder="spring-promo"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#2A5BD7] focus:outline-none"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
              {errorMsg}
            </div>
          )}

          {summary && results && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                <span className="text-emerald-700">Created: {summary.createdCount}</span>
                <span className="text-rose-700">Failed: {summary.failedCount}</span>
              </div>
              <div className="max-h-48 overflow-x-auto overflow-y-auto rounded-lg border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Destination</th>
                      <th className="px-3 py-2">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {results.map((item) => (
                      <tr key={item.index}>
                        <td className="px-3 py-2 text-slate-500">{item.index + 1}</td>
                        <td className="max-w-[180px] truncate px-3 py-2 text-slate-800">
                          {item.inputUrl}
                        </td>
                        <td className="px-3 py-2">
                          {item.status === 'created' && item.link ? (
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-emerald-700">
                                {item.link.shortPath}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(item.link!.shortPath, item.link!.alias)
                                }
                                className="inline-flex items-center gap-1 rounded border border-slate-200 px-1.5 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                              >
                                {copiedAlias === item.link.alias ? (
                                  <>
                                    <Check className="h-3 w-3 text-emerald-600" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" />
                                    Copy
                                  </>
                                )}
                              </button>
                            </div>
                          ) : (
                            <span className="text-rose-600">{item.error || 'Error'}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2A5BD7] px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#1E46B3] disabled:opacity-60"
            >
              <Upload className="h-4 w-4" />
              {submitting ? 'Creating links...' : 'Create Bulk Links'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
