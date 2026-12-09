'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  Edit3,
  FolderKanban,
  Link2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { CampaignDTO, UtmParams } from '@/shared/types';
import { apiClient, ApiClientError } from '@/frontend/lib/api-client';

export function CampaignsView() {
  const [campaigns, setCampaigns] = useState<CampaignDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CampaignDTO | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [utmSource, setUtmSource] = useState('');
  const [utmMedium, setUtmMedium] = useState('');
  const [utmCampaign, setUtmCampaign] = useState('');
  const [utmTerm, setUtmTerm] = useState('');
  const [utmContent, setUtmContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadCampaigns = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiClient.listCampaigns();
      setCampaigns(res.campaigns);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load campaigns.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCampaigns();
  }, [loadCampaigns]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setUtmSource('');
    setUtmMedium('');
    setUtmCampaign('');
    setUtmTerm('');
    setUtmContent('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (campaign: CampaignDTO) => {
    setEditing(campaign);
    setName(campaign.name);
    setDescription(campaign.description ?? '');
    setUtmSource(campaign.defaultUtm.source ?? '');
    setUtmMedium(campaign.defaultUtm.medium ?? '');
    setUtmCampaign(campaign.defaultUtm.campaign ?? '');
    setUtmTerm(campaign.defaultUtm.term ?? '');
    setUtmContent(campaign.defaultUtm.content ?? '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    const defaultUtm: UtmParams = {
      ...(utmSource.trim() ? { source: utmSource.trim() } : {}),
      ...(utmMedium.trim() ? { medium: utmMedium.trim() } : {}),
      ...(utmCampaign.trim() ? { campaign: utmCampaign.trim() } : {}),
      ...(utmTerm.trim() ? { term: utmTerm.trim() } : {}),
      ...(utmContent.trim() ? { content: utmContent.trim() } : {}),
    };

    try {
      if (editing) {
        const res = await apiClient.updateCampaign(editing.id, {
          name: name.trim(),
          description: description.trim() ? description.trim() : null,
          defaultUtm,
        });
        setCampaigns((prev) =>
          prev.map((c) => (c.id === editing.id ? res.campaign : c)),
        );
      } else {
        const res = await apiClient.createCampaign({
          name: name.trim(),
          ...(description.trim() ? { description: description.trim() } : {}),
          defaultUtm,
        });
        setCampaigns((prev) => [res.campaign, ...prev]);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Unable to save campaign.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (campaign: CampaignDTO) => {
    try {
      await apiClient.deleteCampaign(campaign.id);
      setCampaigns((prev) => prev.filter((c) => c.id !== campaign.id));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete campaign.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Campaigns &amp; UTM Tracking
          </h1>
          <p className="text-sm text-slate-600">
            Organize links into marketing campaigns with reusable UTM defaults.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#2A5BD7] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#1E46B3]"
        >
          <Plus className="h-4 w-4" />
          New Campaign
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading campaigns...
        </div>
      ) : campaigns.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <FolderKanban className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-bold text-slate-900">No campaigns yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Create your first campaign to automatically attach UTM tracking tags to links.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#2A5BD7] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E46B3]"
          >
            <Plus className="h-4 w-4" />
            Create Campaign
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {campaigns.map((campaign) => {
            const utmEntries = Object.entries(campaign.defaultUtm ?? {}).filter(([, v]) =>
              Boolean(v),
            );
            return (
              <article
                key={campaign.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold text-slate-900">
                        {campaign.name}
                      </h3>
                      {campaign.description && (
                        <p className="mt-1 text-xs text-slate-600">{campaign.description}</p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(campaign)}
                        aria-label={`Edit ${campaign.name}`}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(campaign)}
                        aria-label={`Delete ${campaign.name}`}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {utmEntries.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {utmEntries.map(([k, v]) => (
                        <span
                          key={k}
                          className="rounded-full bg-[#EEF4FF] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#2A5BD7]"
                        >
                          utm_{k}={v}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
                  <div className="flex items-center gap-4 font-semibold text-slate-700">
                    <span>{campaign.linkCount} links</span>
                    <span>{campaign.clickCount} clicks</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/links?campaignId=${encodeURIComponent(campaign.id)}`}
                      className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-[#2A5BD7]"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      Links
                    </Link>
                    <Link
                      href={`/analytics?campaignId=${encodeURIComponent(campaign.id)}`}
                      className="inline-flex items-center gap-1 font-semibold text-[#2A5BD7] hover:text-[#1E46B3]"
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                      Analytics
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Campaign Modal / Mobile Drawer */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 shadow-xl sm:max-h-[90vh] sm:rounded-2xl sm:p-6">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 sm:hidden" />
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {editing ? 'Edit Campaign' : 'Create Campaign'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Campaign Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Spring Product Launch"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-[#2A5BD7] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Multi-channel launch links"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-[#2A5BD7] focus:outline-none"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="mb-2 text-xs font-bold text-slate-800">Default UTM Parameters</p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600">
                      utm_source
                    </label>
                    <input
                      type="text"
                      value={utmSource}
                      onChange={(e) => setUtmSource(e.target.value)}
                      placeholder="newsletter"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#2A5BD7] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600">
                      utm_medium
                    </label>
                    <input
                      type="text"
                      value={utmMedium}
                      onChange={(e) => setUtmMedium(e.target.value)}
                      placeholder="email"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#2A5BD7] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600">
                      utm_campaign
                    </label>
                    <input
                      type="text"
                      value={utmCampaign}
                      onChange={(e) => setUtmCampaign(e.target.value)}
                      placeholder="spring-launch"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#2A5BD7] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600">
                      utm_term
                    </label>
                    <input
                      type="text"
                      value={utmTerm}
                      onChange={(e) => setUtmTerm(e.target.value)}
                      placeholder="url-shortener"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#2A5BD7] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      utm_content
                    </label>
                    <input
                      type="text"
                      value={utmContent}
                      onChange={(e) => setUtmContent(e.target.value)}
                      placeholder="hero-cta"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#2A5BD7] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#2A5BD7] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E46B3] disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : editing ? 'Save Campaign' : 'Create Campaign'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
