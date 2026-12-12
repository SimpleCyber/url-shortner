'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderKanban,
  HelpCircle,
  Home,
  Link2,
  LogOut,
  Menu,
  MessageCircle,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { useWorkspace } from '@/frontend/hooks/use-workspace';
import { ThemeToggle } from '@/frontend/components/ThemeToggle';
import { PageNotFound404 } from '@/frontend/components/PageNotFound404';
import { AnimatedLogoMascot } from '@/frontend/components/AnimatedLogoMascot';
import { SiteFavicon } from '@/frontend/components/SiteFavicon';
import { apiClient } from '@/frontend/lib/api-client';
import type { LinkDTO } from '@/shared/types';
import { isAdminEmail } from '@/shared/admin';
import {
  signOutAuth,
  subscribeAuthState,
  type AuthUser,
} from '@/frontend/lib/firebase-auth';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Home', icon: Home },
  { href: '/links', label: 'Links', icon: Link2 },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/campaigns', label: 'Campaigns', icon: FolderKanban },
  { href: '/bio', label: 'Link-in-Bio', icon: Smartphone },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { workspace, isLoading, ensureWorkspace, leaveWorkspace } = useWorkspace();

  const [railExpanded, setRailExpanded] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [cachedLinks, setCachedLinks] = useState<LinkDTO[]>([]);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [provisioning, setProvisioning] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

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

  useEffect(() => {
    if (!searchOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [searchOpen]);

  if (!authLoading && !authUser && !signingOut) {
    return <PageNotFound404 backHref="/" />;
  }

  if (signingOut || authLoading || isLoading || !authUser || !workspace) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#FAFAFA]">
        <div className="flex flex-col items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="Loading"
            className="h-11 w-11 animate-pulse rounded-xl object-contain"
          />
          <p className="text-sm font-medium text-neutral-600">Loading...</p>
        </div>
      </div>
    );
  }

  const avatarInitial =
    authUser.displayName?.trim().charAt(0).toUpperCase() ||
    authUser.email?.trim().charAt(0).toUpperCase() ||
    workspace.name.trim().charAt(0).toUpperCase() ||
    'U';

  const handleSearchFocus = async () => {
    setSearchOpen(true);
    if (!workspace) return;
    setSearchLoading(cachedLinks.length === 0);
    try {
      const res = await apiClient.listLinks();
      setCachedLinks(res.links);
    } catch {
      // Non-fatal in quick search
    } finally {
      setSearchLoading(false);
    }
  };

  const trimmedSearch = searchValue.trim().toLowerCase();
  const filteredSearchLinks = (
    trimmedSearch
      ? cachedLinks.filter(
          (l) =>
            l.alias.toLowerCase().includes(trimmedSearch) ||
            l.shortPath.toLowerCase().includes(trimmedSearch) ||
            l.destinationUrl.toLowerCase().includes(trimmedSearch) ||
            (l.title ?? '').toLowerCase().includes(trimmedSearch),
        )
      : cachedLinks
  ).slice(0, 6);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchValue.trim();
    setSearchOpen(false);
    if (trimmed) {
      router.push(`/links?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push('/links');
    }
    setMobileMenuOpen(false);
  };

  const handleLeave = async () => {
    setSigningOut(true);
    setSwitcherOpen(false);
    await signOutAuth();
    await leaveWorkspace();
    router.replace('/');
  };

  return (
    <div className="flex min-h-screen w-full max-w-full overflow-x-clip bg-[#F4F6FA] text-slate-900">
      {/* Desktop Collapsible Left Rail */}
      <aside
        aria-label="Primary navigation"
        className={`sticky top-0 z-40 hidden h-screen shrink-0 self-start flex-col border-r border-[#E2E7F0] bg-white transition-all duration-200 md:flex ${
          railExpanded ? 'w-56' : 'w-14'
        }`}
      >
        <div className="relative flex h-14 items-center justify-center px-2.5">
          <Link
            href="/dashboard"
            className={`flex items-center gap-2.5 overflow-hidden ${railExpanded ? 'w-full px-1' : ''}`}
            title="Home"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Brand logo"
              className="h-8 w-8 shrink-0 rounded-lg object-contain dark:bg-white dark:p-1"
            />
            {railExpanded && (
              <span className="truncate text-base font-extrabold tracking-tight text-[#111111]">
                LinkStudio
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setRailExpanded((prev) => !prev)}
            aria-label={railExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
            className="absolute -right-3 top-11 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-[#E2E7F0] bg-white text-slate-500 shadow-xs transition hover:bg-slate-50 hover:text-[#0B1736]"
          >
            {railExpanded ? (
              <ChevronLeft className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        <div className="relative px-2.5 pb-2 pt-2">
          <Link
            href="/dashboard"
            aria-label="Create new"
            className={`group relative flex h-9 items-center justify-center gap-2 rounded-md bg-[#111111] font-semibold text-white transition hover:bg-[#262626] ${
              railExpanded ? 'w-full px-3' : 'w-9'
            }`}
          >
            <Plus className="h-4 w-4 shrink-0" />
            {railExpanded && <span className="text-sm">Create new</span>}
            {!railExpanded && (
              <span
                role="tooltip"
                className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 hidden -translate-y-1/2 items-center whitespace-nowrap rounded-md bg-[#111111] px-2.5 py-1 text-xs font-semibold text-white shadow-md group-hover:flex group-focus-visible:flex dark:bg-white dark:text-[#0B1736] dark:shadow-lg"
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-1 top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 bg-[#111111] dark:bg-white"
                />
                Create new
              </span>
            )}
          </Link>
        </div>

        <nav className="flex flex-1 flex-col gap-1 py-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/dashboard'
                ? pathname === '/dashboard'
                : pathname.startsWith(item.href);
            return (
              <div key={item.href} className="relative flex items-center px-2.5">
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-[#111111] dark:bg-[#5B8DEF]"
                  />
                )}
                <Link
                  href={item.href}
                  aria-label={item.label}
                  className={`group relative flex h-9 w-full items-center gap-3 rounded-md px-2 text-sm font-medium transition ${
                    active
                      ? 'bg-neutral-100 text-[#111111] dark:bg-slate-800 dark:text-white'
                      : 'text-neutral-600 hover:bg-neutral-100 hover:text-[#111111] dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-white'
                  } ${railExpanded ? '' : 'justify-center'}`}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  {railExpanded && <span className="truncate">{item.label}</span>}
                  {!railExpanded && (
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 hidden -translate-y-1/2 items-center whitespace-nowrap rounded-md bg-[#111111] px-2.5 py-1 text-xs font-semibold text-white shadow-md group-hover:flex group-focus-visible:flex dark:bg-white dark:text-[#0B1736] dark:shadow-lg"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -left-1 top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 bg-[#111111] dark:bg-white"
                      />
                      {item.label}
                    </span>
                  )}
                </Link>
              </div>
            );
          })}
        </nav>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-64 max-w-[80vw] flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
              <Link
                href="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo.png"
                  alt="Brand logo"
                  className="h-8 w-8 rounded-lg object-contain dark:bg-white dark:p-1"
                />
                <span className="text-base font-extrabold text-[#111111]">LinkStudio</span>
              </Link>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-3">
              <Link
                href="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2A5BD7] px-4 py-2.5 text-sm font-semibold text-white shadow-sm"
              >
                <Plus className="h-4 w-4" />
                <span>Create new</span>
              </Link>
            </div>

            <nav className="flex flex-1 flex-col gap-1 px-3 py-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      active
                        ? 'bg-[#EEF4FF] text-[#2A5BD7] dark:bg-slate-800 dark:text-[#8CB4FF]'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-slate-200 p-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setSwitcherOpen(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-xl border border-slate-200 px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-white">
                  {avatarInitial}
                </span>
                <span className="min-w-0 flex-1 truncate">{workspace.name}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 border-b border-[#E2E7F0]/70 bg-white dark:border-slate-800">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
            {/* Mobile Hamburger & Brand (hidden on desktop where sidebar shows logo) */}
            <div className="flex items-center gap-2 md:hidden">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <Menu className="h-5 w-5" />
              </button>
              <Link href="/dashboard" className="flex items-center gap-1.5">
                <AnimatedLogoMascot
                  className="h-7 w-7 dark:rounded-lg dark:bg-white dark:p-0.5"
                  badge={false}
                />
              </Link>
            </div>

            {/* Right-aligned Search & Controls (matching Bitly header) */}
            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <div ref={searchContainerRef} className="relative">
                <form
                  onSubmit={handleSearchSubmit}
                  className="relative flex w-40 items-center sm:w-64"
                >
                  <Search className="pointer-events-none absolute left-2.5 h-4 w-4 text-slate-500" />
                  <input
                    type="search"
                    value={searchValue}
                    onFocus={handleSearchFocus}
                    onChange={(e) => {
                      setSearchValue(e.target.value);
                      if (!searchOpen) setSearchOpen(true);
                    }}
                    placeholder="Search links or URLs..."
                    aria-label="Search links"
                    className="h-8 w-full rounded-md border border-transparent bg-[#F4F6FA] pl-8 pr-3 text-xs text-[#0B1736] placeholder-slate-400 transition focus:border-[#CBD5E1] focus:bg-white focus:outline-none"
                  />
                </form>

                {searchOpen && (
                  <div
                    role="listbox"
                    aria-label="Matching short links"
                    className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-xl border border-[#E2E7F0] bg-white shadow-xl sm:w-96"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2 dark:border-slate-800">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {trimmedSearch ? 'Matching links' : 'Recent links'}
                      </span>
                      {searchLoading && (
                        <span className="text-[11px] text-slate-400">Searching...</span>
                      )}
                    </div>

                    <div className="max-h-72 overflow-y-auto p-1.5">
                      {!searchLoading && filteredSearchLinks.length === 0 && (
                        <div className="px-3 py-5 text-center text-xs text-slate-500">
                          {trimmedSearch
                            ? `No links matching "${searchValue.trim()}".`
                            : 'No short links created yet.'}
                        </div>
                      )}

                      {filteredSearchLinks.map((link) => (
                        <div
                          key={link.id}
                          className="group flex items-center gap-2.5 rounded-lg px-2.5 py-2 transition hover:bg-slate-50 dark:hover:bg-slate-800/70"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              router.push(`/analytics?linkId=${encodeURIComponent(link.id)}`);
                            }}
                            className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#E2E7F0] bg-[#F4F6FA]">
                              <SiteFavicon url={link.destinationUrl} className="h-4 w-4" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center gap-1.5">
                                <span className="truncate text-xs font-semibold text-[#0B1736]">
                                  {link.title || `/r/${link.alias}`}
                                </span>
                                <span className="shrink-0 rounded bg-[#EEF4FF] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#2A5BD7] dark:bg-slate-800 dark:text-[#8CB4FF]">
                                  /r/{link.alias}
                                </span>
                              </span>
                              <span className="block truncate text-[11px] text-slate-500">
                                {link.destinationUrl}
                              </span>
                            </span>
                          </button>

                          <span className="shrink-0 text-[11px] font-medium text-slate-400">
                            {link.clickCount}
                          </span>
                          <a
                            href={link.shortPath}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open /r/${link.alias}`}
                            onClick={() => setSearchOpen(false)}
                            className="rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-[#0B1736] dark:hover:bg-slate-700"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-slate-100 bg-[#FAFBFD] px-3 py-2 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          const q = searchValue.trim();
                          setSearchOpen(false);
                          router.push(q ? `/links?q=${encodeURIComponent(q)}` : '/links');
                        }}
                        className="flex w-full items-center justify-between text-xs font-semibold text-[#2A5BD7] hover:underline dark:text-[#8CB4FF]"
                      >
                        <span>
                          {trimmedSearch
                            ? `View all results for "${searchValue.trim()}"`
                            : 'Open all links'}
                        </span>
                        <span>&rarr;</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {!pathname.startsWith('/admin') && (
                <button
                  id="chat-with-us"
                  type="button"
                  aria-label="Chat with support"
                  title="Chat with support"
                  onClick={() => window.$HelpDeck?.toggle?.()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E2E7F0] bg-white px-2.5 text-xs font-semibold text-[#0B1736] transition hover:bg-slate-50"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#2A5BD7]" />
                  <span className="hidden sm:inline">Support</span>
                </button>
              )}

              <button
                type="button"
                aria-label="Workspace help and privacy info"
                onClick={() => setHelpOpen(true)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 hover:text-[#0B1736]"
              >
                <HelpCircle className="h-[18px] w-[18px]" />
              </button>

              <span className="hidden h-5 w-px bg-[#E2E7F0] sm:inline-block" aria-hidden="true" />

              {/* Avatar Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setSwitcherOpen((prev) => !prev)}
                  aria-label="Account menu"
                  aria-expanded={switcherOpen}
                  className="relative flex h-8 w-8 items-center justify-center rounded-full border border-[#CBD5E1] bg-[#F4F6FA] text-xs font-bold text-[#111111] transition hover:bg-neutral-200"
                >
                  {avatarInitial}
                  <span
                    aria-hidden="true"
                    className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#EE6123] ring-2 ring-white"
                  />
                </button>

                {switcherOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setSwitcherOpen(false)}
                      aria-hidden="true"
                    />
                    <div
                      role="menu"
                      className="absolute right-0 top-full z-50 mt-2 w-60 rounded-lg border border-[#E2E7F0] bg-white p-1.5 shadow-lg"
                    >
                      <div className="border-b border-[#F1F5F9] px-3 py-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-bold text-[#111111]">
                            {authUser.displayName || 'Signed-in User'}
                          </p>
                          {isAdminEmail(authUser.email) && (
                            <span className="shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                              Admin
                            </span>
                          )}
                        </div>
                        {authUser.email && (
                          <p className="truncate text-[11px] text-neutral-500">{authUser.email}</p>
                        )}
                      </div>
                      <div className="py-1">
                        <ThemeToggle variant="menu-item" />
                        {isAdminEmail(authUser.email) && (
                          <Link
                            href="/admin"
                            role="menuitem"
                            onClick={() => setSwitcherOpen(false)}
                            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-100 hover:text-[#111111]"
                          >
                            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Admin Console</span>
                          </Link>
                        )}
                        <Link
                          href="/settings"
                          role="menuitem"
                          onClick={() => setSwitcherOpen(false)}
                          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-100 hover:text-[#111111]"
                        >
                          <Settings className="h-3.5 w-3.5" />
                          <span>Settings</span>
                        </Link>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleLeave}
                          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>Sign out</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-5 sm:px-6 sm:py-7">
          {children}
        </main>
      </div>

      {/* Help Modal */}
      {helpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                LinkStudio &amp; Privacy Guide
              </h2>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 text-sm text-slate-600">
              <div className="space-y-2 rounded-lg border border-[#E2E7F0] bg-[#FAFBFD] p-4">
                <p className="font-semibold text-slate-900">Privacy-Safe Telemetry</p>
                <p className="text-xs leading-relaxed text-slate-600">
                  Every click captures timestamp, referrer hostname (no query tokens), device/OS/browser,
                  UTM parameters, coarse country header, and an HMAC-SHA256 salted IP hash. Raw IP
                  addresses are never persisted.
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="rounded-xl bg-[#2A5BD7] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E46B3]"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
