'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  BarChart3,
  Calendar,
  Check,
  ChevronDown,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  FolderKanban,
  Layers,
  Link2,
  Lock,
  PauseCircle,
  PlayCircle,
  Plus,
  QrCode,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { CampaignDTO, LinkDTO, UpdateLinkInput } from '@/shared/types';
import { apiClient, ApiClientError, formatShortUrl } from '@/frontend/lib/api-client';
import { BulkCreateModal } from '@/frontend/components/BulkCreateModal';

function toLocalDatetimeInput(iso?: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function LinksManager() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';
  const initialCampaign = searchParams.get('campaignId') ?? '';

  const [links, setLinks] = useState<LinkDTO[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignDTO[]>([]);
  const [query, setQuery] = useState(initialQuery);
  const [campaignFilter, setCampaignFilter] = useState(initialCampaign);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);
  const [campaignMenuOpen, setCampaignMenuOpen] = useState(false);
  const campaignDropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!campaignMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        campaignDropdownRef.current &&
        !campaignDropdownRef.current.contains(e.target as Node)
      ) {
        setCampaignMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCampaignMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [campaignMenuOpen]);

  // Modals
  const [bulkOpen, setBulkOpen] = useState(false);
  const [qrLink, setQrLink] = useState<LinkDTO | null>(null);
  const [editingLink, setEditingLink] = useState<LinkDTO | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deletingLink, setDeletingLink] = useState<LinkDTO | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // Create form state
  const [newDestUrl, setNewDestUrl] = useState('');
  const [newAlias, setNewAlias] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newExpiresAt, setNewExpiresAt] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newCampaignId, setNewCampaignId] = useState('');
  const [newQrEnabled, setNewQrEnabled] = useState(true);
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Edit form state
  const [editDestUrl, setEditDestUrl] = useState('');
  const [editAlias, setEditAlias] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editExpiresAt, setEditExpiresAt] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [clearPassword, setClearPassword] = useState(false);
  const [editCampaignId, setEditCampaignId] = useState('');
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [linksRes, campaignsRes] = await Promise.all([
        apiClient.listLinks({
          ...(query.trim() ? { q: query.trim() } : {}),
          ...(campaignFilter ? { campaignId: campaignFilter } : {}),
        }),
        apiClient.listCampaigns(),
      ]);
      setLinks(linksRes.links);
      setCampaigns(campaignsRes.campaigns);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load links.');
    } finally {
      setLoading(false);
    }
  }, [query, campaignFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    setQuery(searchParams.get('q') ?? '');
    setCampaignFilter(searchParams.get('campaignId') ?? '');
  }, [searchParams]);

  const campaignMap = new Map(campaigns.map((c) => [c.id, c.name]));

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 2600);
  }, []);

  const handleCopy = async (link: LinkDTO) => {
    try {
      await navigator.clipboard.writeText(formatShortUrl(link.shortPath));
      setCopiedId(link.id);
      showToast(`Copied /r/${link.alias}`);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleToggleActive = async (link: LinkDTO) => {
    const nextActive = !link.isActive;
    setTogglingId(link.id);
    setErrorMsg(null);
    // Optimistically reflect pause/resume immediately in UI
    setLinks((prev) =>
      prev.map((item) => (item.id === link.id ? { ...item, isActive: nextActive } : item)),
    );
    try {
      const res = await apiClient.updateLink(link.id, { isActive: nextActive });
      setLinks((prev) =>
        prev.map((item) =>
          item.id === link.id ? { ...res.link, isActive: res.link.isActive } : item,
        ),
      );
      showToast(
        nextActive ? `Resumed /r/${link.alias}` : `Paused /r/${link.alias}`,
      );
    } catch (err) {
      // Revert optimistic update on failure
      setLinks((prev) =>
        prev.map((item) => (item.id === link.id ? { ...item, isActive: link.isActive } : item)),
      );
      const msg = err instanceof Error ? err.message : 'Failed to update link status.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingLink) return;
    const deletedAlias = deletingLink.alias;
    setDeleteBusy(true);
    try {
      await apiClient.deleteLink(deletingLink.id);
      setLinks((prev) => prev.filter((item) => item.id !== deletingLink.id));
      setDeletingLink(null);
      showToast(`Deleted /r/${deletedAlias}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to delete link.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setDeleteBusy(false);
    }
  };

  const openEditModal = (link: LinkDTO) => {
    setEditingLink(link);
    setEditDestUrl(link.destinationUrl);
    setEditAlias(link.alias);
    setEditTitle(link.title ?? '');
    setEditExpiresAt(toLocalDatetimeInput(link.expiresAt));
    setEditPassword('');
    setClearPassword(false);
    setEditCampaignId(link.campaignId ?? '');
    setEditError(null);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLink) return;
    setEditError(null);
    setEditSubmitting(true);

    const payload: UpdateLinkInput = {
      destinationUrl: editDestUrl.trim(),
      customAlias: editAlias.trim() !== editingLink.alias ? editAlias.trim() : undefined,
      title: editTitle.trim() ? editTitle.trim() : null,
      campaignId: editCampaignId ? editCampaignId : null,
      expiresAt: editExpiresAt ? new Date(editExpiresAt).toISOString() : null,
    };
    if (clearPassword) {
      payload.password = null;
    } else if (editPassword.length > 0) {
      payload.password = editPassword;
    }

    try {
      const res = await apiClient.updateLink(editingLink.id, payload);
      setLinks((prev) => prev.map((item) => (item.id === editingLink.id ? res.link : item)));
      setEditingLink(null);
    } catch (err) {
      setEditError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Unable to update link.',
      );
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setCreateSubmitting(true);

    try {
      await apiClient.createLink({
        destinationUrl: newDestUrl.trim(),
        ...(newAlias.trim() ? { customAlias: newAlias.trim() } : {}),
        ...(newTitle.trim() ? { title: newTitle.trim() } : {}),
        ...(newCampaignId ? { campaignId: newCampaignId } : {}),
        ...(newExpiresAt ? { expiresAt: new Date(newExpiresAt).toISOString() } : {}),
        ...(newPassword ? { password: newPassword } : {}),
        qrEnabled: newQrEnabled,
      });
      setCreateOpen(false);
      setNewDestUrl('');
      setNewAlias('');
      setNewTitle('');
      setNewExpiresAt('');
      setNewPassword('');
      setNewCampaignId('');
      await loadData();
    } catch (err) {
      setCreateError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Unable to create link.',
      );
    } finally {
      setCreateSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Short Links</h1>
          <p className="text-sm text-slate-600">
            Create, filter, protect, and manage all short URLs in your workspace.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setBulkOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
          >
            <Layers className="h-4 w-4 text-[#2A5BD7]" />
            <span>Bulk Create</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCreateError(null);
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2A5BD7] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#1E46B3]"
          >
            <Plus className="h-4 w-4" />
            <span>Create Link</span>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by alias, URL, or title..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-[#2A5BD7] focus:bg-white focus:outline-none"
          />
        </div>
        <div ref={campaignDropdownRef} className="relative sm:w-60">
          <button
            type="button"
            onClick={() => setCampaignMenuOpen((prev) => !prev)}
            aria-haspopup="listbox"
            aria-expanded={campaignMenuOpen}
            aria-label="Filter by campaign"
            className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition ${
              campaignMenuOpen
                ? 'border-[#2A5BD7] bg-white text-[#0B1736] ring-2 ring-[#2A5BD7]/15'
                : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 hover:bg-white'
            }`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <FolderKanban className="h-4 w-4 shrink-0 text-[#2A5BD7]" />
              <span className="truncate">
                {campaignFilter
                  ? (campaignMap.get(campaignFilter) ?? 'Selected campaign')
                  : 'All campaigns'}
              </span>
            </span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ${
                campaignMenuOpen ? 'rotate-180 text-[#2A5BD7]' : ''
              }`}
            />
          </button>

          {campaignMenuOpen && (
            <div
              role="listbox"
              aria-label="Campaign filter options"
              className="absolute right-0 z-30 mt-2 max-h-64 w-full min-w-[220px] overflow-y-auto rounded-xl border border-[#E2E7F0] bg-white p-1.5 shadow-lg"
            >
              <button
                type="button"
                role="option"
                aria-selected={campaignFilter === ''}
                onClick={() => {
                  setCampaignFilter('');
                  setCampaignMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold transition ${
                  campaignFilter === ''
                    ? 'bg-[#EEF4FF] text-[#2A5BD7]'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>All campaigns</span>
                {campaignFilter === '' && <Check className="h-3.5 w-3.5 text-[#2A5BD7]" />}
              </button>

              {campaigns.length > 0 && (
                <div className="my-1 h-px bg-slate-100" />
              )}

              {campaigns.map((c) => {
                const selected = campaignFilter === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      setCampaignFilter(c.id);
                      setCampaignMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
                      selected
                        ? 'bg-[#EEF4FF] font-semibold text-[#2A5BD7]'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">{c.name}</span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#2A5BD7]" />}
                  </button>
                );
              })}

              {campaigns.length === 0 && (
                <p className="px-3 py-2 text-[11px] text-slate-400">
                  No campaigns created yet
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Links List */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading short links...
        </div>
      ) : links.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Link2 className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-bold text-slate-900">No links found</h2>
          <p className="mt-1 text-sm text-slate-500">
            Create your first short link or adjust your search filters.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {links.map((link) => {
            const isExpired =
              link.expiresAt !== null &&
              link.expiresAt !== undefined &&
              Date.parse(link.expiresAt) <= Date.now();
            return (
              <article
                key={link.id}
                data-testid={`link-card-${link.alias}`}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300"
              >
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-bold text-slate-900">
                        {link.title || link.alias}
                      </h3>
                      {!link.isActive && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          Paused
                        </span>
                      )}
                      {isExpired && (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                          Expired
                        </span>
                      )}
                      {link.hasPassword && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          <Lock className="h-3 w-3" />
                          Protected
                        </span>
                      )}
                      {link.campaignId && campaignMap.has(link.campaignId) && (
                        <span className="rounded-full bg-[#EEF4FF] px-2 py-0.5 text-[11px] font-semibold text-[#2A5BD7]">
                          {campaignMap.get(link.campaignId)}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={link.shortPath}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-[#2A5BD7] hover:underline"
                      >
                        <span>{formatShortUrl(link.shortPath)}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopy(link)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        {copiedId === link.id ? (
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

                    <p className="truncate text-xs text-slate-500">{link.destinationUrl}</p>

                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">
                        {link.clickCount} clicks
                      </span>
                      {link.expiresAt && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          Expires {new Date(link.expiresAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      href={`/analytics?linkId=${encodeURIComponent(link.id)}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                      Stats
                    </Link>
                    <button
                      type="button"
                      onClick={() => setQrLink(link)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      QR
                    </button>
                    <button
                      type="button"
                      disabled={togglingId === link.id}
                      onClick={() => handleToggleActive(link)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
                        link.isActive
                          ? 'border-slate-200 text-slate-700 hover:bg-slate-50'
                          : 'border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100/70'
                      }`}
                    >
                      {link.isActive ? (
                        <>
                          <PauseCircle className="h-3.5 w-3.5" />
                          {togglingId === link.id ? 'Pausing...' : 'Pause'}
                        </>
                      ) : (
                        <>
                          <PlayCircle className="h-3.5 w-3.5 text-emerald-600" />
                          {togglingId === link.id ? 'Resuming...' : 'Resume'}
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(link)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingLink(link)}
                      aria-label={`Delete ${link.alias}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create Link Modal / Mobile Drawer */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 shadow-xl sm:max-h-[90vh] sm:rounded-2xl sm:p-6">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 sm:hidden" />
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Create Short Link</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Destination URL *
                </label>
                <input
                  type="url"
                  required
                  value={newDestUrl}
                  onChange={(e) => setNewDestUrl(e.target.value)}
                  placeholder="https://example.com/landing"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#2A5BD7] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Custom alias
                  </label>
                  <input
                    type="text"
                    value={newAlias}
                    onChange={(e) => setNewAlias(e.target.value)}
                    placeholder="auto-generated if blank"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#2A5BD7] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Title</label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="My link title"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#2A5BD7] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Expiration date
                  </label>
                  <input
                    type="datetime-local"
                    value={newExpiresAt}
                    onChange={(e) => setNewExpiresAt(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#2A5BD7] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Password (optional)
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 4 chars"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#2A5BD7] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Campaign</label>
                <select
                  value={newCampaignId}
                  onChange={(e) => setNewCampaignId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#2A5BD7] focus:outline-none"
                >
                  <option value="">No campaign</option>
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 pt-1 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={newQrEnabled}
                  onChange={(e) => setNewQrEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#2A5BD7]"
                />
                Enable QR Code for this link
              </label>

              {createError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {createError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createSubmitting}
                  className="rounded-xl bg-[#2A5BD7] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E46B3] disabled:opacity-60"
                >
                  {createSubmitting ? 'Creating...' : 'Create Link'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Link Modal / Mobile Drawer */}
      {editingLink && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 shadow-xl sm:max-h-[90vh] sm:rounded-2xl sm:p-6">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 sm:hidden" />
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                Edit Link ({editingLink.alias})
              </h2>
              <button
                type="button"
                onClick={() => setEditingLink(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Destination URL
                </label>
                <input
                  type="url"
                  required
                  value={editDestUrl}
                  onChange={(e) => setEditDestUrl(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#2A5BD7] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Alias</label>
                  <input
                    type="text"
                    required
                    value={editAlias}
                    onChange={(e) => setEditAlias(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#2A5BD7] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Title</label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#2A5BD7] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Expiration date
                  </label>
                  <input
                    type="datetime-local"
                    value={editExpiresAt}
                    onChange={(e) => setEditExpiresAt(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#2A5BD7] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Campaign
                  </label>
                  <select
                    value={editCampaignId}
                    onChange={(e) => setEditCampaignId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#2A5BD7] focus:outline-none"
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
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Update password (leave blank to keep current)
                </label>
                <input
                  type="password"
                  disabled={clearPassword}
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder="New password (min 4 chars)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#2A5BD7] focus:outline-none disabled:bg-slate-100"
                />
                {editingLink.hasPassword && (
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={clearPassword}
                      onChange={(e) => setClearPassword(e.target.checked)}
                    />
                    Remove password protection
                  </label>
                )}
              </div>

              {editError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {editError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingLink(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="rounded-xl bg-[#2A5BD7] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E46B3] disabled:opacity-60"
                >
                  {editSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QR Preview Modal / Mobile Drawer */}
      {qrLink && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4">
          <div className="w-full max-w-sm rounded-t-2xl border border-slate-200 bg-white p-5 text-center shadow-xl sm:rounded-2xl sm:p-6">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 sm:hidden" />
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">QR Code: /r/{qrLink.alias}</h2>
              <button
                type="button"
                onClick={() => setQrLink(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={apiClient.buildQrUrl({ target: qrLink.alias, format: 'svg', size: 256 })}
              alt={`QR code for ${qrLink.alias}`}
              className="mx-auto h-52 w-52 rounded-2xl border border-slate-200 bg-white p-2"
            />
            <p className="mt-2 truncate font-mono text-xs text-slate-500">
              {formatShortUrl(qrLink.shortPath)}
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <a
                href={apiClient.buildQrUrl({
                  target: qrLink.alias,
                  format: 'svg',
                  size: 512,
                  download: true,
                })}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                SVG
              </a>
              <a
                href={apiClient.buildQrUrl({
                  target: qrLink.alias,
                  format: 'png',
                  size: 512,
                  download: true,
                })}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2A5BD7] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E46B3]"
              >
                <Download className="h-3.5 w-3.5" />
                PNG
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal / Mobile Drawer */}
      {deletingLink && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-link-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-2xl border border-slate-200 bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <Trash2 className="h-5 w-5" />
                </span>
                <div>
                  <h2 id="delete-link-title" className="text-base font-bold text-slate-900">
                    Delete short link?
                  </h2>
                  <p className="text-xs text-slate-500">
                    This action cannot be undone.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeletingLink(null)}
                disabled={deleteBusy}
                aria-label="Close delete confirmation"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="font-mono text-xs font-bold text-[#0B1736]">
                /r/{deletingLink.alias}
              </p>
              <p className="mt-0.5 truncate text-xs text-slate-500">
                {deletingLink.destinationUrl}
              </p>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-600">
              Visitors opening <span className="font-mono font-semibold">/r/{deletingLink.alias}</span> will no longer be redirected.
            </p>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingLink(null)}
                disabled={deleteBusy}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={deleteBusy}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {deleteBusy ? 'Deleting...' : 'Delete link'}
              </button>
            </div>
          </div>
        </div>
      )}

      <BulkCreateModal
        isOpen={bulkOpen}
        onClose={() => setBulkOpen(false)}
        campaigns={campaigns}
        onCreated={() => void loadData()}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-lg transition-all ${
            toast.tone === 'error'
              ? 'bg-rose-600 text-white'
              : 'bg-[#0B1736] text-white'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              toast.tone === 'error' ? 'bg-rose-200' : 'bg-emerald-400'
            }`}
          />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
