'use client';

import { useEffect } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { isAdminEmail } from '@/shared/admin';
import { subscribeAuthState } from '@/frontend/lib/firebase-auth';

interface HelpDeckUserPayload {
  name?: string;
  email?: string;
  userId: string;
  role?: string;
}

interface HelpDeckApi {
  toggle?: () => void;
  open?: () => void;
  close?: () => void;
  setUser?: (user: HelpDeckUserPayload | null) => void;
  identify?: (user: HelpDeckUserPayload | null) => void;
}

declare global {
  interface Window {
    HELPDECK_WEBSITE_ID?: string;
    HELPDECK_OWNER_ID?: string;
    HELPDECK_USER?: HelpDeckUserPayload;
    HELPDECK_SETTINGS?: {
      draggable?: boolean;
      hideLauncher?: boolean;
      buttonSelector?: string;
      position?: { bottom?: string; right?: string };
    };
    $HelpDeck?: HelpDeckApi;
  }
}

const EXCLUDED_LAUNCHER_PATHS = new Set([
  '/',
  '/login',
  '/signup',
  '/sign-in',
  '/sign-up',
  '/admin',
  '/privacy',
  '/terms',
]);

function isExcludedRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  if (EXCLUDED_LAUNCHER_PATHS.has(pathname)) return true;
  return pathname.startsWith('/admin/');
}

export function HelpDeckWidget() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hide = isExcludedRoute(pathname) || true; // Custom button mode keeps default launcher hidden
    window.HELPDECK_SETTINGS = {
      ...window.HELPDECK_SETTINGS,
      draggable: true,
      hideLauncher: hide,
      buttonSelector: '#chat-with-us',
      position: { bottom: '16px', right: '16px' },
    };
  }, [pathname]);

  useEffect(() => {
    const unsub = subscribeAuthState((user) => {
      if (typeof window === 'undefined') return;
      if (user) {
        const payload: HelpDeckUserPayload = {
          name: user.displayName || user.email?.split('@')[0] || 'LinkStudio User',
          ...(user.email ? { email: user.email } : {}),
          userId: user.uid,
          role: isAdminEmail(user.email) ? 'admin' : 'user',
        };
        window.HELPDECK_USER = payload;
        window.$HelpDeck?.setUser?.(payload);
        window.$HelpDeck?.identify?.(payload);
      } else {
        window.HELPDECK_USER = undefined;
        window.$HelpDeck?.setUser?.(null);
      }
    });
    return () => unsub();
  }, []);

  return (
    <Script id="helpdeck-widget" strategy="afterInteractive">{`
      window.HELPDECK_WEBSITE_ID = "ws_1797065930598_sges9lm02";
      window.HELPDECK_OWNER_ID = "c77uN9hZnAd7NUCxmcspVJxPapm1";
      window.HELPDECK_SETTINGS = {
        draggable: true,
        hideLauncher: true,
        buttonSelector: "#chat-with-us",
        position: { bottom: "16px", right: "16px" }
      };
      (function() {
        var s = document.createElement("script");
        s.src = "https://help-deck-gamma.vercel.app/widget-loader.js";
        s.async = 1;
        document.head.appendChild(s);
      })();
    `}</Script>
  );
}
