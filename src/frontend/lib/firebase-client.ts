'use client';

import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';

let cachedApp: FirebaseApp | null = null;

/**
 * Optional lazy Firebase client SDK initialization.
 * Reads ONLY public NEXT_PUBLIC_FIREBASE_* env vars and gracefully returns null if unset.
 */
export function getFirebaseClientApp(): FirebaseApp | null {
  if (typeof window === 'undefined') {
    return null;
  }
  if (cachedApp) {
    return cachedApp;
  }

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  const messagingSenderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;

  if (!apiKey || !projectId || !appId) {
    return null;
  }

  if (getApps().length > 0) {
    cachedApp = getApp();
    return cachedApp;
  }

  cachedApp = initializeApp({
    apiKey,
    authDomain,
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
  });

  return cachedApp;
}
