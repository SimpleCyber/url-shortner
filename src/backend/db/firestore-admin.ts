import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getFirebaseAdminEnvConfig } from '../config/env';

const globalForFirebase = globalThis as unknown as {
  __urlShortenerFirebaseApp?: App;
  __urlShortenerFirestore?: Firestore;
  __urlShortenerFirestoreProjectId?: string;
};

export function getFirebaseAdminApp(): App {
  const config = getFirebaseAdminEnvConfig();

  if (
    globalForFirebase.__urlShortenerFirebaseApp &&
    globalForFirebase.__urlShortenerFirestoreProjectId === config.projectId
  ) {
    return globalForFirebase.__urlShortenerFirebaseApp;
  }

  const existing = getApps().find((a) => a.name === 'url-shortener-admin');
  if (existing) {
    globalForFirebase.__urlShortenerFirebaseApp = existing;
    globalForFirebase.__urlShortenerFirestoreProjectId = config.projectId;
    return existing;
  }

  const app =
    !config.emulatorHost && config.clientEmail && config.privateKey
      ? initializeApp(
          {
            credential: cert({
              projectId: config.projectId,
              clientEmail: config.clientEmail,
              privateKey: config.privateKey,
            }),
            projectId: config.projectId,
          },
          'url-shortener-admin',
        )
      : initializeApp(
          {
            projectId: config.projectId,
          },
          'url-shortener-admin',
        );

  globalForFirebase.__urlShortenerFirebaseApp = app;
  globalForFirebase.__urlShortenerFirestoreProjectId = config.projectId;
  return app;
}

export function getFirestoreAdmin(): Firestore {
  const config = getFirebaseAdminEnvConfig();
  if (
    globalForFirebase.__urlShortenerFirestore &&
    globalForFirebase.__urlShortenerFirestoreProjectId === config.projectId
  ) {
    return globalForFirebase.__urlShortenerFirestore;
  }

  const app = getFirebaseAdminApp();
  const db = getFirestore(app);
  try {
    db.settings({ ignoreUndefinedProperties: true });
  } catch {
    // Ignore if settings were already applied on a hot-reloaded instance
  }

  globalForFirebase.__urlShortenerFirestore = db;
  return db;
}
