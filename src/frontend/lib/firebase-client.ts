'use client';

import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';

let cachedApp: FirebaseApp | null = null;

/**
 * Optional lazy Firebase client SDK initialization.
 * Reads ONLY public FIREBASE_* env vars and gracefully returns null if unset.
 */
export function getFirebaseClientApp(): FirebaseApp | null {
  if (typeof window === 'undefined') {
    return null;
  }
  if (cachedApp) {
    return cachedApp;
  }

  const apiKey = process.env.FIREBASE_API_KEY;
  const authDomain = process.env.FIREBASE_AUTH_DOMAIN;
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const storageBucket = process.env.FIREBASE_STORAGE_BUCKET;
  const messagingSenderId = process.env.FIREBASE_MESSAGING_SENDER_ID;
  const appId = process.env.FIREBASE_APP_ID;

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
