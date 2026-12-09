'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Copy,
  Eye,
  ExternalLink,
  Globe,
  ImagePlus,
  Link2,
  Palette,
  Plus,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
  UserCircle2,
} from 'lucide-react';
import { BIO_THEMES, HEX_COLOR_REGEX } from '@/shared/constants';
import type {
  BioAvatarType,
  BioLinkItemInput,
  BioPageDTO,
  BioTheme,
  LinkDTO,
} from '@/shared/types';
import { normalizeBioSlug } from '@/shared/validation';
import { apiClient, ApiClientError, formatShortUrl } from '@/frontend/lib/api-client';
import { useWorkspace } from '@/frontend/hooks/use-workspace';
import { BIO_PRESET_AVATARS, BioAvatar } from '@/frontend/components/BioAvatar';
import { SiteFavicon } from '@/frontend/components/SiteFavicon';

const THEME_META: Record<
  BioTheme,
  { label: string; previewClass: string; swatchClass: string; mutedClass: string }
> = {
  light: {
    label: 'Light',
    previewClass: 'bg-[#F8FAFC] text-[#0B1736]',
    swatchClass: 'bg-[#F8FAFC] border-slate-300',
    mutedClass: 'text-slate-500',
  },
  ocean: {
    label: 'Ocean',
    previewClass: 'bg-gradient-to-b from-sky-50 via-blue-50 to-indigo-100 text-[#0B1736]',
    swatchClass: 'bg-gradient-to-br from-sky-200 to-indigo-300 border-sky-300',
    mutedClass: 'text-slate-600',
  },
  sunset: {
    label: 'Sunset',
    previewClass: 'bg-gradient-to-b from-amber-50 via-orange-50 to-rose-100 text-[#0B1736]',
    swatchClass: 'bg-gradient-to-br from-amber-200 to-rose-300 border-rose-300',
    mutedClass: 'text-slate-600',
  },
  slate: {
    label: 'Midnight',
    previewClass: 'bg-[#070B14] text-white',
    swatchClass: 'bg-[#0B1220] border-slate-700',
    mutedClass: 'text-slate-400',
  },
};

const ACCENT_PRESETS = ['#2A5BD7', '#111111', '#0EA5E9', '#10B981', '#F43F5E', '#7C3AED'];

function createItemKey(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `bio-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function BioBuilder() {
  const { workspace } = useWorkspace();
  const [bioPages, setBioPages] = useState<BioPageDTO[]>([]);
  const [savedBio, setSavedBio] = useState<BioPageDTO | null>(null);
  const [deletingBio, setDeletingBio] = useState<BioPageDTO | null>(null);
  const [deleteBioBusy, setDeleteBioBusy] = useState(false);
  const [workspaceLinks, setWorkspaceLinks] = useState<LinkDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const [slug, setSlug] = useState('');
  const [title, setTitle] = useState('');
  const [bio, setBio] = useState('');
  const [theme, setTheme] = useState<BioTheme>('light');
  const [accentColor, setAccentColor] = useState('#2A5BD7');
  const [avatarType, setAvatarType] = useState<BioAvatarType>('initial');
  const [avatarValue, setAvatarValue] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [items, setItems] = useState<Array<BioLinkItemInput & { _key: string }>>([]);

  const [selectedLinkId, setSelectedLinkId] = useState('');
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const attachDropdownRef = useRef<HTMLDivElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const applyBioPage = useCallback((bp: BioPageDTO) => {
    setSavedBio(bp);
    setSlug(bp.slug);
    setTitle(bp.title);
    setBio(bp.bio);
    setTheme(bp.theme);
    setAccentColor(bp.accentColor);
    setAvatarType(bp.avatarType ?? 'initial');
    setAvatarValue(bp.avatarValue ?? '');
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
  }, []);

  const startNewBioPage = useCallback(() => {
    setSavedBio(null);
    setSlug('');
    setTitle('');
    setBio('');
    setTheme('light');
    setAccentColor('#2A5BD7');
    setAvatarType('initial');
    setAvatarValue('');
    setAvatarError(null);
    setErrorMsg(null);
    setSuccessMsg(null);
    setItems([
      {
        _key: createItemKey(),
        label: 'Visit our website',
        url: 'https://example.com',
        order: 0,
        isActive: true,
      },
    ]);
  }, []);

  const writeBioCache = useCallback(
    (nextPages: BioPageDTO[], nextLinks?: LinkDTO[]) => {
      if (!workspace || typeof window === 'undefined') return;
      try {
        const cacheKey = `bio_builder_cache_${workspace.id}`;
        const prev = JSON.parse(window.sessionStorage.getItem(cacheKey) || '{}') as Record<
          string,
          unknown
        >;
        window.sessionStorage.setItem(
          cacheKey,
          JSON.stringify({
            ...prev,
            bioPages: nextPages,
            bioPage: nextPages[0] ?? null,
            ...(nextLinks ? { links: nextLinks } : {}),
          }),
        );
      } catch {
        // Ignore storage quota errors
      }
    },
    [workspace],
  );

  const loadInitial = useCallback(async () => {
    const cacheKey = workspace ? `bio_builder_cache_${workspace.id}` : null;
    let hasCachedBio = false;

    if (cacheKey && typeof window !== 'undefined') {
      try {
        const raw = window.sessionStorage.getItem(cacheKey);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            bioPage?: BioPageDTO | null;
            bioPages?: BioPageDTO[];
            links?: LinkDTO[];
          };
          if (Array.isArray(parsed.links)) {
            setWorkspaceLinks(parsed.links);
          }
          const cachedList = Array.isArray(parsed.bioPages)
            ? parsed.bioPages
            : parsed.bioPage
              ? [parsed.bioPage]
              : [];
          if (cachedList.length > 0) {
            setBioPages(cachedList);
            applyBioPage(cachedList[0]);
            hasCachedBio = true;
            setLoading(false);
          }
        }
      } catch {
        // Ignore corrupt session cache
      }
    }

    if (!hasCachedBio) {
      setLoading(true);
    }

    // Fetch bio pages and links independently so slow links query never blocks bio editor
    const bioPromise = apiClient
      .getWorkspaceBio()
      .then((bioRes) => {
        const list = bioRes.bioPages ?? (bioRes.bioPage ? [bioRes.bioPage] : []);
        setBioPages(list);
        if (list.length > 0) {
          applyBioPage(list[0]);
        } else if (!hasCachedBio) {
          startNewBioPage();
        }
        writeBioCache(list);
      })
      .catch((err) => {
        if (!hasCachedBio) {
          setErrorMsg(err instanceof Error ? err.message : 'Unable to load bio builder.');
        }
      })
      .finally(() => {
        setLoading(false);
      });

    const linksPromise = apiClient
      .listLinks()
      .then((linksRes) => {
        setWorkspaceLinks(linksRes.links);
        if (cacheKey && typeof window !== 'undefined') {
          try {
            const prev = JSON.parse(window.sessionStorage.getItem(cacheKey) || '{}') as Record<
              string,
              unknown
            >;
            window.sessionStorage.setItem(
              cacheKey,
              JSON.stringify({ ...prev, links: linksRes.links }),
            );
          } catch {
            // Ignore storage quota errors
          }
        }
      })
      .catch(() => {
        // Non-fatal: bio editor still works without attach-link list
      });

    await Promise.all([bioPromise, linksPromise]);
  }, [workspace, applyBioPage, startNewBioPage, writeBioCache]);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    if (!attachMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (attachDropdownRef.current && !attachDropdownRef.current.contains(e.target as Node)) {
        setAttachMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAttachMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [attachMenuOpen]);

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setAvatarError(null);
    setSuccessMsg(null);
    setUploadingAvatar(true);

    const localPreviewUrl = URL.createObjectURL(file);
    setAvatarType('upload');
    setAvatarValue(localPreviewUrl);

    try {
      const res = await apiClient.uploadAvatar(file);
      setAvatarType('upload');
      setAvatarValue(res.url);
      setSuccessMsg('Image uploaded. Click Save & Publish to apply.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to upload avatar.';
      setAvatarError(msg);
      setErrorMsg(msg);
      setAvatarValue(savedBio?.avatarValue ?? '');
    } finally {
      URL.revokeObjectURL(localPreviewUrl);
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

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

  const updateItem = (key: string, patch: Partial<BioLinkItemInput>) => {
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
        ...(savedBio ? { id: savedBio.id } : { createNew: true }),
        slug: normalizeBioSlug(slug),
        title: title.trim(),
        bio: bio.trim(),
        theme,
        accentColor: HEX_COLOR_REGEX.test(accentColor) ? accentColor : '#2A5BD7',
        avatarType,
        ...(avatarValue.trim() ? { avatarValue: avatarValue.trim() } : {}),
        items: items.map((item, idx) => ({
          ...(item.id ? { id: item.id } : {}),
          label: item.label.trim(),
          url: item.url.trim(),
          ...(item.linkId ? { linkId: item.linkId } : {}),
          order: idx,
          isActive: item.isActive,
        })),
      });
      applyBioPage(res.bioPage);
      const nextPages = [
        res.bioPage,
        ...bioPages.filter((p) => p.id !== res.bioPage.id),
      ];
      setBioPages(nextPages);
      writeBioCache(nextPages);
      setSuccessMsg(savedBio ? 'Link-in-Bio page updated!' : 'New Link-in-Bio page created!');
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

  const handleDeleteBioConfirm = async () => {
    if (!deletingBio) return;
    setDeleteBioBusy(true);
    try {
      await apiClient.deleteWorkspaceBio(deletingBio.id);
      const nextPages = bioPages.filter((p) => p.id !== deletingBio.id);
      setBioPages(nextPages);
      writeBioCache(nextPages);
      if (savedBio?.id === deletingBio.id) {
        if (nextPages.length > 0) {
          applyBioPage(nextPages[0]);
        } else {
          startNewBioPage();
        }
      }
      setDeletingBio(null);
      setSuccessMsg(`Deleted /bio/${deletingBio.slug}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete bio page.');
    } finally {
      setDeleteBioBusy(false);
    }
  };

  const activeAccent = HEX_COLOR_REGEX.test(accentColor) ? accentColor : '#2A5BD7';
  const activeCount = items.filter((i) => i.isActive).length;
  const themeMeta = THEME_META[theme];

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-14 animate-pulse rounded-xl bg-slate-200/70" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="h-96 animate-pulse rounded-2xl border border-[#E2E7F0] bg-white" />
          <div className="h-96 animate-pulse rounded-2xl border border-[#E2E7F0] bg-white" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0B1736]">
            Link-in-Bio Studio
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Create and manage multiple mobile-first bio pages with click tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={startNewBioPage}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2A5BD7] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1E46B3]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Bio Page</span>
          </button>

          {savedBio && (
            <>
              <button
                type="button"
                onClick={handleCopyPublicUrl}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E7F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1736] transition hover:bg-slate-50"
              >
                {copiedUrl ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied /bio/{savedBio.slug}
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-slate-500" />
                    Copy /bio/{savedBio.slug}
                  </>
                )}
              </button>
              <a
                href={`/bio/${savedBio.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1736] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Page
              </a>
            </>
          )}
        </div>
      </div>

      {/* Multi-Bio Page Switcher */}
      {bioPages.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {bioPages.map((bp) => {
            const active = savedBio?.id === bp.id;
            return (
              <div
                key={bp.id}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs transition ${
                  active
                    ? 'border-[#2A5BD7] bg-[#EEF4FF] text-[#2A5BD7] dark:border-[#5B8DEF] dark:bg-[#2A5BD7]/20 dark:text-[#8CB4FF]'
                    : 'border-[#E2E7F0] bg-white text-[#0B1736] hover:bg-slate-50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setSuccessMsg(null);
                    applyBioPage(bp);
                  }}
                  className="flex items-center gap-2 text-left"
                >
                  <span className="font-semibold">{bp.title}</span>
                  <span className="font-mono text-[11px] opacity-75">/bio/{bp.slug}</span>
                  <span className="text-[10px] opacity-65">({bp.viewCount} views)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeletingBio(bp)}
                  aria-label={`Delete /bio/${bp.slug}`}
                  className="rounded p-0.5 text-rose-500 opacity-75 hover:bg-rose-50 hover:opacity-100"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            );
          })}
          {!savedBio && (
            <span className="inline-flex items-center gap-1 rounded-xl border border-dashed border-[#2A5BD7] bg-[#EEF4FF]/50 px-3 py-1.5 text-xs font-semibold text-[#2A5BD7] dark:border-[#5B8DEF] dark:bg-[#2A5BD7]/15 dark:text-[#8CB4FF]">
              Creating new bio page...
            </span>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Editor Column */}
        <form
          onSubmit={handleSave}
          className="divide-y divide-[#EEF2F7] rounded-2xl border border-[#E2E7F0] bg-white shadow-xs dark:divide-slate-800"
        >
          {/* Section 1: Profile */}
          <div className="space-y-4 p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                1. Profile &amp; URL
              </h2>
              {savedBio && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Eye className="h-3.5 w-3.5 text-slate-400" />
                  {savedBio.viewCount} views
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="bio-slug" className="block text-xs font-semibold text-[#0B1736]">
                  Public URL Slug *
                </label>
                <div className="mt-1.5 flex items-center rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] transition focus-within:border-[#2A5BD7] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#2A5BD7]/15">
                  <span className="pl-3 font-mono text-xs text-slate-500">/bio/</span>
                  <input
                    id="bio-slug"
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="my-brand"
                    className="w-full rounded-r-lg bg-transparent px-1.5 py-2 text-sm text-[#0B1736] placeholder-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="bio-title" className="block text-xs font-semibold text-[#0B1736]">
                  Display Title *
                </label>
                <input
                  id="bio-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Acme Studio"
                  className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0B1736] placeholder-slate-400 transition focus:border-[#2A5BD7] focus:outline-none focus:ring-2 focus:ring-[#2A5BD7]/15"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="bio-description"
                className="block text-xs font-semibold text-[#0B1736]"
              >
                Short Bio
              </label>
              <textarea
                id="bio-description"
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Sharing our latest launches, guides, and resources."
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0B1736] placeholder-slate-400 transition focus:border-[#2A5BD7] focus:outline-none focus:ring-2 focus:ring-[#2A5BD7]/15"
              />
            </div>

            {/* Avatar / Icon Picker */}
            <div className="space-y-3 rounded-xl border border-[#E2E7F0] bg-[#FAFBFD] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#0B1736]">Profile Avatar / Icon</span>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'initial', label: 'First Char', icon: Sparkles },
                      { id: 'favicon', label: 'Website Icon', icon: Globe },
                      { id: 'preset', label: 'Avatar', icon: UserCircle2 },
                      { id: 'upload', label: 'Upload', icon: ImagePlus },
                    ] as const
                  ).map(({ id, label, icon: Icon }) => {
                    const active = avatarType === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setAvatarType(id);
                          if (id === 'preset' && !avatarValue.startsWith('avatar-')) {
                            setAvatarValue('avatar-1');
                          } else if (id === 'favicon' && !avatarValue.includes('.')) {
                            const firstExternal = items.find((i) => i.url.includes('.'))?.url ?? '';
                            if (firstExternal) setAvatarValue(firstExternal);
                          }
                        }}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                          active
                            ? 'border-[#2A5BD7] bg-[#EEF4FF] text-[#2A5BD7] dark:border-[#5B8DEF] dark:bg-[#2A5BD7]/20 dark:text-[#8CB4FF]'
                            : 'border-[#E2E7F0] bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <BioAvatar
                  title={title}
                  accentColor={activeAccent}
                  avatarType={avatarType}
                  avatarValue={avatarValue}
                  fallbackWebsiteUrl={items[0]?.url}
                  sizeClass="h-12 w-12 shrink-0"
                  textSizeClass="text-lg"
                />

                {avatarType === 'initial' && (
                  <p className="text-xs text-slate-500">
                    Displays your title&apos;s first character on your chosen accent color.
                  </p>
                )}

                {avatarType === 'favicon' && (
                  <div className="flex-1">
                    <input
                      type="text"
                      value={avatarValue}
                      onChange={(e) => setAvatarValue(e.target.value)}
                      placeholder="https://flejet.in (auto-fetches site icon)"
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0B1736] placeholder-slate-400 focus:border-[#2A5BD7] focus:outline-none"
                    />
                  </div>
                )}

                {avatarType === 'preset' && (
                  <div className="flex flex-wrap items-center gap-2">
                    {BIO_PRESET_AVATARS.map(({ id, label, Component }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setAvatarValue(id)}
                        title={label}
                        className={`overflow-hidden rounded-full transition ${
                          avatarValue === id
                            ? 'ring-2 ring-[#2A5BD7] ring-offset-2'
                            : 'opacity-75 hover:opacity-100'
                        }`}
                      >
                        <Component className="h-9 w-9" />
                      </button>
                    ))}
                  </div>
                )}

                {avatarType === 'upload' && (
                  <div className="flex flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1736] transition hover:bg-slate-50">
                        <ImagePlus className="h-3.5 w-3.5 text-[#2A5BD7]" />
                        <span>{uploadingAvatar ? 'Uploading...' : 'Choose image'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                          onChange={handleAvatarFileChange}
                          disabled={uploadingAvatar}
                          className="hidden"
                        />
                      </label>
                      <span className="text-[11px] text-slate-500">
                        {avatarValue.startsWith('http')
                          ? 'Saved to Cloudinary'
                          : 'PNG, JPG, WebP, SVG (max 2 MB)'}
                      </span>
                    </div>
                    {avatarError && (
                      <p className="text-[11px] font-medium text-rose-500">{avatarError}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Section 2: Appearance */}
          <div className="space-y-4 p-5 sm:p-6">
            <div className="flex items-center gap-1.5">
              <Palette className="h-3.5 w-3.5 text-slate-400" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                2. Theme &amp; Accent
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <span className="block text-xs font-semibold text-[#0B1736]">Background Theme</span>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {BIO_THEMES.map((t) => {
                    const meta = THEME_META[t];
                    const selected = theme === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTheme(t)}
                        className={`flex flex-col items-center gap-1.5 rounded-xl border p-2 text-[11px] font-semibold transition ${
                          selected
                            ? 'border-[#2A5BD7] bg-[#EEF4FF]/60 text-[#2A5BD7] ring-1 ring-[#2A5BD7]/30 dark:border-[#5B8DEF] dark:bg-[#2A5BD7]/20 dark:text-[#8CB4FF]'
                            : 'border-[#E2E7F0] bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span className={`h-5 w-5 rounded-full border ${meta.swatchClass}`} />
                        <span>{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#0B1736]">Button Accent</span>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {ACCENT_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAccentColor(preset)}
                      aria-label={`Set accent color ${preset}`}
                      style={{ backgroundColor: preset }}
                      className={`h-7 w-7 rounded-full transition ${
                        activeAccent.toUpperCase() === preset
                          ? 'ring-2 ring-[#0B1736] ring-offset-2 dark:ring-white dark:ring-offset-[#111827]'
                          : 'opacity-85 hover:opacity-100'
                      }`}
                    />
                  ))}
                  <div className="flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-2 py-1">
                    <input
                      type="color"
                      value={activeAccent}
                      onChange={(e) => setAccentColor(e.target.value.toUpperCase())}
                      aria-label="Custom accent color picker"
                      className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <input
                      type="text"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      maxLength={7}
                      aria-label="Accent hex code"
                      className="w-16 bg-transparent font-mono text-xs text-[#0B1736] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Bio Links */}
          <div className="space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  3. Links ({activeCount}/{items.length} visible)
                </h2>
              </div>
              <button
                type="button"
                onClick={addBlankItem}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1736] transition hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5 text-[#2A5BD7]" />
                Add Link
              </button>
            </div>

            {workspaceLinks.length > 0 && (
              <div className="flex flex-col gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3 sm:flex-row sm:items-center">
                <div ref={attachDropdownRef} className="relative flex-1">
                  <button
                    type="button"
                    onClick={() => setAttachMenuOpen((prev) => !prev)}
                    aria-haspopup="listbox"
                    aria-expanded={attachMenuOpen}
                    aria-label="Attach an existing short link"
                    className={`flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2 text-left text-xs transition ${
                      attachMenuOpen
                        ? 'border-[#2A5BD7] ring-2 ring-[#2A5BD7]/15'
                        : 'border-[#E2E7F0] hover:border-slate-300'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Link2 className="h-3.5 w-3.5 shrink-0 text-[#2A5BD7]" />
                      <span
                        className={`truncate ${
                          selectedLinkId ? 'font-medium text-[#0B1736]' : 'text-slate-500'
                        }`}
                      >
                        {selectedLinkId
                          ? (() => {
                              const found = workspaceLinks.find((l) => l.id === selectedLinkId);
                              return found
                                ? `/r/${found.alias} — ${found.title || found.destinationUrl}`
                                : 'Attach one of your existing short links...';
                            })()
                          : 'Attach one of your existing short links...'}
                      </span>
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ${
                        attachMenuOpen ? 'rotate-180 text-[#2A5BD7]' : ''
                      }`}
                    />
                  </button>

                  {attachMenuOpen && (
                    <div
                      role="listbox"
                      aria-label="Existing short links"
                      className="absolute left-0 z-30 mt-1.5 max-h-60 w-full overflow-y-auto rounded-xl border border-[#E2E7F0] bg-white p-1.5 shadow-lg"
                    >
                      {workspaceLinks.map((l) => {
                        const selected = selectedLinkId === l.id;
                        return (
                          <button
                            key={l.id}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            onClick={() => {
                              setSelectedLinkId(l.id);
                              setAttachMenuOpen(false);
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition ${
                              selected
                                ? 'bg-[#EEF4FF] font-semibold text-[#2A5BD7]'
                                : 'text-[#0B1736] hover:bg-slate-50'
                            }`}
                          >
                            <span className="min-w-0 truncate">
                              <span className="font-mono font-semibold">/r/{l.alias}</span>
                              <span className="mx-1.5 text-slate-400">&mdash;</span>
                              <span className="text-slate-600">{l.title || l.destinationUrl}</span>
                            </span>
                            {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#2A5BD7]" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!selectedLinkId}
                  onClick={addFromShortLink}
                  className="rounded-lg bg-[#0B1736] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-40"
                >
                  Attach
                </button>
              </div>
            )}

            <div className="space-y-2.5">
              {items.map((item, index) => (
                <div
                  key={item._key}
                  className={`rounded-xl border p-3 transition ${
                    item.isActive
                      ? 'border-[#E2E7F0] bg-white'
                      : 'border-slate-200/70 bg-slate-50/70 opacity-75'
                  }`}
                >
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                    <span className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#F4F6FA] text-[11px] font-bold text-slate-500 sm:inline-flex">
                      {index + 1}
                    </span>
                    <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        value={item.label}
                        onChange={(e) => updateItem(item._key, { label: e.target.value })}
                        placeholder="Button label (e.g. Portfolio)"
                        className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B1736] placeholder-slate-400 focus:border-[#2A5BD7] focus:outline-none"
                      />
                      <input
                        type="url"
                        required
                        value={item.url}
                        onChange={(e) => updateItem(item._key, { url: e.target.value })}
                        placeholder="https://example.com"
                        className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-mono text-xs text-slate-700 placeholder-slate-400 focus:border-[#2A5BD7] focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => updateItem(item._key, { isActive: !item.isActive })}
                        className={`mr-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                          item.isActive
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {item.isActive ? 'Visible' : 'Hidden'}
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(index, -1)}
                        disabled={index === 0}
                        aria-label="Move link up"
                        className="rounded-md border border-[#E2E7F0] bg-white p-1.5 text-slate-500 hover:bg-slate-50 disabled:opacity-35"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(index, 1)}
                        disabled={index === items.length - 1}
                        aria-label="Move link down"
                        className="rounded-md border border-[#E2E7F0] bg-white p-1.5 text-slate-500 hover:bg-slate-50 disabled:opacity-35"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item._key)}
                        aria-label="Remove bio link"
                        className="rounded-md border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {items.length === 0 && (
                <div className="rounded-xl border border-dashed border-[#CBD5E1] py-6 text-center text-xs text-slate-500">
                  No links added yet. Click &ldquo;Add Link&rdquo; above to get started.
                </div>
              )}
            </div>
          </div>

          {/* Footer Save Bar */}
          <div className="space-y-3 bg-[#FAFBFD] p-5 sm:p-6">
            {errorMsg && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-800">
                {errorMsg}
              </div>
            )}
            {successMsg && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
                {successMsg}
              </div>
            )}
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Changes go live immediately at{' '}
                <span className="font-mono font-medium text-[#0B1736]">
                  /bio/{normalizeBioSlug(slug) || 'your-slug'}
                </span>
              </p>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-[#2A5BD7] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1E46B3] disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save & Publish'}
              </button>
            </div>
          </div>
        </form>

        {/* Live Phone Preview Column */}
        <div className="lg:sticky lg:top-20">
          <div className="flex flex-col items-center rounded-2xl border border-[#E2E7F0] bg-white p-5 shadow-xs">
            <div className="mb-4 flex w-full items-center justify-between text-xs font-semibold text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Smartphone className="h-4 w-4 text-[#2A5BD7]" />
                Mobile Preview
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[10px] text-slate-600">
                /bio/{normalizeBioSlug(slug) || 'slug'}
              </span>
            </div>

            {/* Phone Frame */}
            <div
              style={{ color: theme === 'slate' ? '#FFFFFF' : '#0B1736' }}
              className={`relative w-full max-w-[300px] overflow-hidden rounded-[2.4rem] border-[6px] border-[#0B1736] px-5 pb-6 pt-3 shadow-xl dark:border-slate-700 ${themeMeta.previewClass}`}
            >
              {/* Notch */}
              <div className="mx-auto mb-5 h-4 w-20 rounded-full bg-[#0B1736]" />

              <div className="flex flex-col items-center text-center">
                <BioAvatar
                  title={title}
                  accentColor={activeAccent}
                  avatarType={avatarType}
                  avatarValue={avatarValue}
                  fallbackWebsiteUrl={items[0]?.url}
                  sizeClass="h-16 w-16"
                  textSizeClass="text-2xl"
                />
                <h3
                  style={{ color: theme === 'slate' ? '#FFFFFF' : '#0B1736' }}
                  className="mt-3 text-base font-bold tracking-tight"
                >
                  {title.trim() || 'Your Bio Title'}
                </h3>
                <p
                  style={{ color: theme === 'slate' ? '#94A3B8' : '#475569' }}
                  className="mt-1 text-xs leading-relaxed"
                >
                  {bio.trim() || 'Your short bio description appears here.'}
                </p>
              </div>

              <div className="mt-5 space-y-2.5">
                {items
                  .filter((i) => i.isActive)
                  .map((item) => (
                    <div
                      key={item._key}
                      style={{ backgroundColor: activeAccent }}
                      className="flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs"
                    >
                      <SiteFavicon url={item.url} className="h-4 w-4 shrink-0 rounded bg-white/90 p-0.5" />
                      <span className="min-w-0 flex-1 truncate text-center">
                        {item.label || 'Untitled link'}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-75" />
                    </div>
                  ))}
                {activeCount === 0 && (
                  <p className={`py-5 text-center text-xs ${themeMeta.mutedClass}`}>
                    Add visible links to preview buttons
                  </p>
                )}
              </div>

              <div className="mt-6 flex items-center justify-center gap-1 text-[10px] opacity-65">
                <Sparkles className="h-3 w-3" />
                <span>LinkStudio</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Bio Page Confirmation */}
      {deletingBio && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-2xl border border-[#E2E7F0] bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 sm:hidden" />
            <h2 className="text-base font-bold text-[#0B1736]">Delete bio page?</h2>
            <p className="mt-1.5 text-xs text-slate-500">
              Permanently delete <span className="font-semibold">{deletingBio.title}</span> (
              <span className="font-mono">/bio/{deletingBio.slug}</span>)? Visitors will no longer
              be able to access this page.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingBio(null)}
                disabled={deleteBioBusy}
                className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#0B1736] hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteBioConfirm}
                disabled={deleteBioBusy}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {deleteBioBusy ? 'Deleting...' : 'Delete page'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
