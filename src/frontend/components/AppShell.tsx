'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  HelpCircle,
  Home,
  Link2,
  LogOut,
  Menu,
  Plus,
  QrCode,
  Search,
  Settings,
  Smartphone,
  X,
} from 'lucide-react';
import { useWorkspace } from '@/frontend/hooks/use-workspace';
import { LandingPage } from '@/frontend/components/LandingPage';
import { WorkspaceGate } from '@/frontend/components/WorkspaceGate';
import { WorkspaceWarningBanner } from '@/frontend/components/WorkspaceWarningBanner';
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
  { href: '/', label: 'Home', icon: Home },
  { href: '/links', label: 'Links', icon: Link2 },
  { href: '/qr', label: 'QR Codes', icon: QrCode },
  { href: '/bio', label: 'Link-in-Bio', icon: Smartphone },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/campaigns', label: 'Campaigns', icon: FolderKanban },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { workspace, warning, isLoading, leaveWorkspace } = useWorkspace();

  const [railExpanded, setRailExpanded] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    const unsub = subscribeAuthState(setAuthUser);
    return () => unsub();
  }, []);

  if (isLoading) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#F4F6FA]">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-11 w-11 animate-pulse items-center justify-center rounded-xl bg-[#EE6123] text-xl font-bold text-white">
            b
          </div>
          <p className="text-sm font-medium text-slate-600">Loading workspace...</p>
        </div>
      </div>
    );
  }

  if (!workspace) {
    if (pathname === '/') {
      return <LandingPage />;
    }
    return <WorkspaceGate />;
  }

  const avatarInitial = workspace.name.trim().charAt(0).toUpperCase() || 'W';

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchValue.trim();
    if (trimmed) {
      router.push(`/links?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push('/links');
    }
    setMobileMenuOpen(false);
  };

  const handleLeave = async () => {
    setSwitcherOpen(false);
    await leaveWorkspace();
  };

  return (
    <div className="flex min-h-screen w-full max-w-full overflow-x-clip bg-[#F4F6FA] text-slate-900">
      {/* Desktop Collapsible Left Rail */}
      <aside
        aria-label="Primary navigation"
        className={`sticky top-0 hidden h-screen shrink-0 self-start flex-col border-r border-[#E2E7F0] bg-white transition-all duration-200 md:flex ${
          railExpanded ? 'w-56' : 'w-14'
        }`}
      >
        <div className="relative flex h-14 items-center justify-center px-2.5">
          <Link
            href="/"
            className={`flex items-center gap-2.5 overflow-hidden ${railExpanded ? 'w-full px-1' : ''}`}
            title="Home"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EE6123] text-base font-extrabold text-white">
              b
            </span>
            {railExpanded && (
              <span className="truncate text-base font-bold tracking-tight text-[#0B1736]">
                bitly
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

        <div className="px-2.5 pb-2 pt-2">
          <Link
            href="/"
            className={`flex h-9 items-center justify-center gap-2 rounded-md bg-[#022D94] font-semibold text-white transition hover:bg-[#012273] ${
              railExpanded ? 'w-full px-3' : 'w-9'
            }`}
            title="Quick create"
          >
            <Plus className="h-4 w-4 shrink-0" />
            {railExpanded && <span className="text-sm">Create new</span>}
          </Link>
        </div>

        <nav className="flex flex-1 flex-col gap-1 py-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <div key={item.href} className="relative flex items-center px-2.5">
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-[#022D94]"
                  />
                )}
                <Link
                  href={item.href}
                  title={item.label}
                  className={`flex h-9 w-full items-center gap-3 rounded-md px-2 text-sm font-medium transition ${
                    active
                      ? 'bg-[#EEF4FF] text-[#022D94]'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B1736]'
                  } ${railExpanded ? '' : 'justify-center'}`}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  {railExpanded && <span className="truncate">{item.label}</span>}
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
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EE6123] text-lg font-extrabold text-white">
                  b
                </span>
                <span className="text-base font-bold text-slate-900">Bitly Studio</span>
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
                href="/"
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
                        ? 'bg-[#EEF4FF] text-[#2A5BD7]'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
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
        <header className="sticky top-0 z-30 border-b border-[#E2E7F0]/70 bg-white">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
            {/* Mobile Hamburger & Brand */}
            <div className="flex items-center gap-2 md:hidden">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <Menu className="h-5 w-5" />
              </button>
              <Link href="/" className="flex items-center gap-1.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EE6123] text-sm font-extrabold text-white">
                  b
                </span>
              </Link>
            </div>

            {/* Right-aligned Search & Controls (matching Bitly header) */}
            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <form
                onSubmit={handleSearchSubmit}
                className="relative flex w-40 items-center sm:w-64"
              >
                <Search className="pointer-events-none absolute left-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="search"
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  placeholder="Search..."
                  aria-label="Search links"
                  className="h-8 w-full rounded-md border border-transparent bg-[#F4F6FA] pl-8 pr-3 text-xs text-[#0B1736] placeholder-slate-400 transition focus:border-[#CBD5E1] focus:bg-white focus:outline-none"
                />
              </form>

              <button
                type="button"
                aria-label="Workspace help and privacy info"
                onClick={() => setHelpOpen(true)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 hover:text-[#0B1736]"
              >
                <HelpCircle className="h-[18px] w-[18px]" />
              </button>

              <span className="hidden h-5 w-px bg-[#E2E7F0] sm:inline-block" aria-hidden="true" />

              {authUser ? (
                <button
                  type="button"
                  onClick={() => void signOutAuth()}
                  title={authUser.email ?? 'Signed in'}
                  className="hidden items-center gap-1.5 rounded-md border border-[#E2E7F0] bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:inline-flex"
                >
                  <span className="max-w-[110px] truncate">
                    {authUser.displayName || authUser.email}
                  </span>
                  <span className="text-slate-400">· Sign out</span>
                </button>
              ) : (
                <Link
                  href="/login"
                  className="hidden rounded-md border border-[#CBD5E1] bg-white px-3 py-1 text-xs font-semibold text-[#0B1736] transition hover:bg-slate-50 sm:inline-flex"
                >
                  Log in
                </Link>
              )}

              <button
                type="button"
                onClick={() => setSwitcherOpen(true)}
                aria-label="Workspace details and switcher"
                className="relative flex items-center gap-2 rounded-full border border-[#CBD5E1] bg-white p-0.5 pr-2.5 text-xs font-semibold text-[#0B1736] transition hover:bg-slate-50"
              >
                <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-[#F4F6FA] text-xs font-bold text-[#0B1736]">
                  {avatarInitial}
                  <span
                    aria-hidden="true"
                    className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#EE6123] ring-2 ring-white"
                  />
                </span>
                <span className="hidden max-w-[110px] truncate sm:inline">
                  {workspace.name}
                </span>
              </button>
            </div>
          </div>

          {/* Persistent Guest Workspace Reminder Strip */}
          {!authUser && (
            <div className="border-t border-amber-200/80 bg-amber-50/90 px-3 py-1.5 text-xs text-amber-950 sm:px-6">
              <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <p className="truncate sm:whitespace-normal">
                    <span className="font-semibold">{workspace.name}:</span> Save your workspace
                    name — losing it means permanently losing access to all data.
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <Link
                    href="/login"
                    className="font-semibold text-[#2A5BD7] hover:underline"
                  >
                    Sign in
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSwitcherOpen(true)}
                    className="font-semibold text-amber-900 underline decoration-amber-400 underline-offset-2 hover:text-amber-950"
                  >
                    Details
                  </button>
                </div>
              </div>
            </div>
          )}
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
                Workspace &amp; Privacy Guide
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
              <WorkspaceWarningBanner
                workspaceName={workspace.name}
                normalizedName={workspace.normalizedName}
                warning={warning}
              />
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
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

      {/* Workspace Switcher / Status Modal */}
      {switcherOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-sm font-bold text-white">
                  {avatarInitial}
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">{workspace.name}</h2>
                  <p className="font-mono text-xs text-slate-500">
                    ID: {workspace.normalizedName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSwitcherOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <WorkspaceWarningBanner
              workspaceName={workspace.name}
              normalizedName={workspace.normalizedName}
              warning={warning}
            />

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/settings"
                onClick={() => setSwitcherOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Workspace Settings
              </Link>
              <button
                type="button"
                onClick={handleLeave}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <LogOut className="h-4 w-4" />
                Switch / Leave Workspace
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
