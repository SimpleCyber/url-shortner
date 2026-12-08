'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  ExternalLink,
  Plus,
  Save,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { BIO_THEMES, HEX_COLOR_REGEX } from '@/shared/constants';
import type { BioLinkItemInput, BioPageDTO, BioTheme, LinkDTO } from '@/shared/types';
import { normalizeBioSlug } from '@/shared/validation';
import { apiClient, ApiClientError, formatShortUrl } from '@/frontend/lib/api-client';

const THEME_CLASSES: Record<BioTheme, string> = {
  light: 'bg-slate-50 text-slate-900',
  ocean: 'bg-gradient-to-b from-sky-50 via-blue-50 to-indigo-100 text-slate-900',
  sunset: 'bg-gradient-to-b from-amber-50 via-orange-50 to-rose-100 text-slate-900',
  slate: 'bg-slate-900 text-white',
};

function createItemKey(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `bio-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function BioBuilder() {
  const [savedBio, setSavedBio] = useState<BioPageDTO | null>(null);
  const [workspaceLinks, setWorkspaceLinks] = useState<LinkDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const [slug, setSlug] = useState('');
  const [title, setTitle] = useState('');
  const [bio, setBio] = useState('');
  const [theme, setTheme] = useState<BioTheme>('light');
  const [accentColor, setAccentColor] = useState('#2A5BD7');
  const [items, setItems] = useState<Array<BioLinkItemInput & { _key: string }>>([]);

  const [selectedLinkId, setSelectedLinkId] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    try {
      const [bioRes, linksRes] = await Promise.all([
        apiClient.getWorkspaceBio(),
        apiClient.listLinks(),
      ]);
      setWorkspaceLinks(linksRes.links);
      if (bioRes.bioPage) {
        const bp = bioRes.bioPage;
        setSavedBio(bp);
        setSlug(bp.slug);
        setTitle(bp.title);
        setBio(bp.bio);
        setTheme(bp.theme);
        setAccentColor(bp.accentColor);
        setItems(
          bp.items
            .slice()
            .sort((a, b) => a.order - b.order)
            .map((item) => ({
              _key: item.id,
              id: item.id,
              label: item.label,
              url: item.url,
              linkId: item.linkId,
              order: item.order,
              isActive: item.isActive,
            })),
        );
      } else {
        setItems([
          {
            _key: createItemKey(),
            label: 'Visit our website',
            url: 'https://example.com',
            order: 0,
            isActive: true,
          },
        ]);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load bio builder.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  const addBlankItem = () => {
    setItems((prev) => [
      ...prev,
      {
        _key: createItemKey(),
        label: '',
        url: 'https://',
        order: prev.length,
        isActive: true,
      },
    ]);
  };

  const addFromShortLink = () => {
    if (!selectedLinkId) return;
    const found = workspaceLinks.find((l) => l.id === selectedLinkId);
    if (!found) return;
    setItems((prev) => [
      ...prev,
      {
        _key: createItemKey(),
        label: found.title || `Visit /r/${found.alias}`,
        url: formatShortUrl(found.shortPath),
        linkId: found.id,
        order: prev.length,
        isActive: true,
      },
    ]);
    setSelectedLinkId('');
  };

  const updateItem = (
    key: string,
    patch: Partial<BioLinkItemInput>,
  ) => {
    setItems((prev) =>
      prev.map((item) => (item._key === key ? { ...item, ...patch } : item)),
    );
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= items.length) return;
    setItems((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, moved);
      return copy.map((item, idx) => ({ ...item, order: idx }));
    });
  };

  const removeItem = (key: string) => {
    setItems((prev) =>
      prev
        .filter((item) => item._key !== key)
        .map((item, idx) => ({ ...item, order: idx })),
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSaving(true);

    try {
      const res = await apiClient.upsertWorkspaceBio({
        slug: normalizeBioSlug(slug),
        title: title.trim(),
        bio: bio.trim(),
        theme,
        accentColor: HEX_COLOR_REGEX.test(accentColor) ? accentColor : '#2A5BD7',
        items: items.map((item, idx) => ({
          ...(item.id ? { id: item.id } : {}),
          label: item.label.trim(),
          url: item.url.trim(),
          ...(item.linkId ? { linkId: item.linkId } : {}),
          order: idx,
          isActive: item.isActive,
        })),
      });
      setSavedBio(res.bioPage);
      setSlug(res.bioPage.slug);
      setItems(
        res.bioPage.items
          .slice()
          .sort((a, b) => a.order - b.order)
          .map((item) => ({
            _key: item.id,
            id: item.id,
            label: item.label,
            url: item.url,
            linkId: item.linkId,
            order: item.order,
            isActive: item.isActive,
          })),
      );
      setSuccessMsg('Link-in-Bio page saved!');
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Unable to save bio page.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCopyPublicUrl = async () => {
    if (!savedBio) return;
    const publicUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/bio/${savedBio.slug}`
        : `/bio/${savedBio.slug}`;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading Link-in-Bio builder...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Link-in-Bio Builder</h1>
          <p className="text-sm text-slate-600">
            Design a public mobile landing page and track every link click.
          </p>
        </div>

        {savedBio && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyPublicUrl}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {copiedUrl ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied URL
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy /bio/{savedBio.slug}
                </>
              )}
            </button>
            <a
              href={`/bio/${savedBio.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open Public Page
            </a>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_1fr]">
        {/* Editor Form */}
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="bio-slug" className="block text-xs font-semibold text-slate-700">
                Public Slug *
              </label>
              <div className="mt-1 flex items-center rounded-xl border border-slate-300 bg-slate-50 focus-within:border-[#2A5BD7] focus-within:bg-white">
                <span className="pl-3 font-mono text-xs text-slate-500">/bio/</span>
                <input
                  id="bio-slug"
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="my-brand"
                  className="w-full rounded-r-xl bg-transparent px-2 py-2 text-sm text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="bio-title" className="block text-xs font-semibold text-slate-700">
                Display Title *
              </label>
              <input
                id="bio-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Acme Studio"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#2A5BD7] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="bio-description" className="block text-xs font-semibold text-slate-700">
              Bio Description
            </label>
            <textarea
              id="bio-description"
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Sharing our latest launches, guides, and resources."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#2A5BD7] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Theme</label>
              <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                {BIO_THEMES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTheme(t)}
                    className={`rounded-lg border px-2 py-1.5 text-xs font-semibold capitalize transition ${
                      theme === t
                        ? 'border-[#2A5BD7] bg-[#EEF4FF] text-[#2A5BD7]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Accent Color</label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  type="color"
                  value={HEX_COLOR_REGEX.test(accentColor) ? accentColor : '#2A5BD7'}
                  onChange={(e) => setAccentColor(e.target.value.toUpperCase())}
                  className="h-9 w-11 cursor-pointer rounded-lg border border-slate-300 bg-white p-0.5"
                />
                <input
                  type="text"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  maxLength={7}
                  className="w-full rounded-xl border border-slate-300 px-3 py-1.5 font-mono text-sm text-slate-900 focus:border-[#2A5BD7] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Bio Links Section */}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">Bio Links ({items.length})</h2>
              <button
                type="button"
                onClick={addBlankItem}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5 text-[#2A5BD7]" />
                Add Custom Link
              </button>
            </div>

            {workspaceLinks.length > 0 && (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <select
                  value={selectedLinkId}
                  onChange={(e) => setSelectedLinkId(e.target.value)}
                  aria-label="Add existing workspace short link"
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-[#2A5BD7] focus:outline-none"
                >
                  <option value="">Attach an existing workspace short link...</option>
                  {workspaceLinks.map((l) => (
                    <option key={l.id} value={l.id}>
                      /r/{l.alias} — {l.title || l.destinationUrl}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!selectedLinkId}
                  onClick={addFromShortLink}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Attach Short Link
                </button>
              </div>
            )}

            <div className="space-y-2.5">
              {items.map((item, index) => (
                <div
                  key={item._key}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        value={item.label}
                        onChange={(e) => updateItem(item._key, { label: e.target.value })}
                        placeholder="Button label"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#2A5BD7] focus:outline-none"
                      />
                      <input
                        type="url"
                        required
                        value={item.url}
                        onChange={(e) => updateItem(item._key, { url: e.target.value })}
                        placeholder="https://example.com"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#2A5BD7] focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-end gap-1">
                      <label className="mr-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-600">
                        <input
                          type="checkbox"
                          checked={item.isActive}
                          onChange={(e) =>
                            updateItem(item._key, { isActive: e.target.checked })
                          }
                        />
                        Show
                      </label>
                      <button
                        type="button"
                        onClick={() => moveItem(index, -1)}
                        disabled={index === 0}
                        aria-label="Move link up"
                        className="rounded-md border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(index, 1)}
                        disabled={index === items.length - 1}
                        aria-label="Move link down"
                        className="rounded-md border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item._key)}
                        aria-label="Remove bio link"
                        className="rounded-md border border-rose-200 bg-white p-1 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
              {successMsg}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2A5BD7] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1E46B3] disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving Bio Page...' : 'Save Bio Page'}
            </button>
          </div>
        </form>

        {/* Live Mobile Preview */}
        <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Smartphone className="h-4 w-4" />
            <span>Live Mobile Preview</span>
          </div>
          <div
            className={`w-full max-w-[300px] overflow-hidden rounded-[2rem] border-4 border-slate-800 p-5 shadow-lg ${THEME_CLASSES[theme]}`}
          >
            <div className="flex flex-col items-center text-center">
              <div
                style={{
                  backgroundColor: HEX_COLOR_REGEX.test(accentColor)
                    ? accentColor
                    : '#2A5BD7',
                }}
                className="flex h-14 w-14 items-center justify-center rounded-full text-xl font-bold text-white shadow-sm"
              >
                {(title.trim().charAt(0) || 'B').toUpperCase()}
              </div>
              <h3 className="mt-3 text-base font-bold">
                {title.trim() || 'Your Bio Title'}
              </h3>
              <p className="mt-1 text-xs opacity-80">
                {bio.trim() || 'Your short bio appears here.'}
              </p>
            </div>

            <div className="mt-5 space-y-2.5">
              {items
                .filter((i) => i.isActive)
                .map((item) => (
                  <div
                    key={item._key}
                    style={{
                      backgroundColor: HEX_COLOR_REGEX.test(accentColor)
                        ? accentColor
                        : '#2A5BD7',
                    }}
                    className="w-full truncate rounded-xl px-4 py-2.5 text-center text-xs font-semibold text-white shadow-xs"
                  >
                    {item.label || 'Untitled link'}
                  </div>
                ))}
              {items.filter((i) => i.isActive).length === 0 && (
                <p className="py-4 text-center text-xs opacity-60">
                  Add active links to preview buttons
                </p>
              )}
            </div>

            {savedBio && (
              <p className="mt-6 text-center text-[10px] opacity-60">
                {savedBio.viewCount} page views
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
