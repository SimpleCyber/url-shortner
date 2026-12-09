import fs from 'node:fs';
import path from 'node:path';
import { getStorageDriver, hasFirebaseAdminCredentials, getFirestoreEmulatorHost } from '../config/env';
import { FirestoreClientRepository } from './firestore-client-repository';
import { FirestoreAdminRepository } from './firestore-repository';
import { MemoryRepository } from './memory-repository';
import type { StorageRepository } from './types';

export * from './types';
export { FirestoreClientRepository } from './firestore-client-repository';
export { FirestoreAdminRepository } from './firestore-repository';
export { MemoryRepository } from './memory-repository';

const globalForRepo = globalThis as unknown as {
  __urlShortenerRepo?: StorageRepository;
};

const MUTATING_METHODS = new Set([
  'createWorkspace',
  'createLink',
  'updateLink',
  'deleteLink',
  'incrementLinkClick',
  'createCampaign',
  'updateCampaign',
  'deleteCampaign',
  'upsertBioPage',
  'incrementBioView',
  'incrementBioItemClick',
  'recordClickEvent',
  'clear',
]);

function createPersistentMemoryRepository(): StorageRepository {
  const base = new MemoryRepository();
  const shouldPersist = !process.env.VITEST && process.env.NODE_ENV !== 'test';
  if (!shouldPersist) {
    return base;
  }

  const storePath = process.env.VERCEL
    ? '/tmp/linkstudio-store.json'
    : path.join(process.cwd(), 'data', 'store.json');

  try {
    if (fs.existsSync(storePath)) {
      const parsed = JSON.parse(fs.readFileSync(storePath, 'utf8'));
      base.importState(parsed);
    }
  } catch {
    // Ignore corrupt cache file
  }

  const save = () => {
    try {
      fs.mkdirSync(path.dirname(storePath), { recursive: true });
      fs.writeFileSync(storePath, JSON.stringify(base.exportState()), 'utf8');
    } catch {
      // Non-fatal on read-only filesystems
    }
  };

  return new Proxy(base, {
    get(target, prop, receiver) {
      const value = Reflect.get(target, prop, receiver);
      if (typeof prop === 'string' && MUTATING_METHODS.has(prop) && typeof value === 'function') {
        return async (...args: unknown[]) => {
          const result = await value.apply(target, args);
          save();
          return result;
        };
      }
      return value;
    },
  });
}

function hasFirebaseWebConfig(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() &&
      (process.env.FIREBASE_PROJECT_ID?.trim() || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim()),
  );
}

export function getRepository(): StorageRepository {
  const explicitDriver = process.env.APP_STORAGE_DRIVER?.trim().toLowerCase();
  const useAdminFirestore =
    Boolean(getFirestoreEmulatorHost()) || hasFirebaseAdminCredentials();
  const useClientFirestore =
    !useAdminFirestore &&
    !process.env.VITEST &&
    process.env.NODE_ENV !== 'test' &&
    explicitDriver !== 'memory' &&
    hasFirebaseWebConfig();

  const desiredDriver =
    useAdminFirestore || useClientFirestore ? 'firestore' : getStorageDriver();

  if (
    globalForRepo.__urlShortenerRepo &&
    globalForRepo.__urlShortenerRepo.driver === desiredDriver
  ) {
    return globalForRepo.__urlShortenerRepo;
  }

  let repo: StorageRepository;
  if (useAdminFirestore || explicitDriver === 'firestore') {
    repo = useAdminFirestore
      ? new FirestoreAdminRepository()
      : new FirestoreClientRepository();
  } else if (useClientFirestore) {
    repo = new FirestoreClientRepository();
  } else {
    repo = createPersistentMemoryRepository();
  }

  globalForRepo.__urlShortenerRepo = repo;
  return repo;
}

export function resetRepositoryForTesting(): void {
  if (globalForRepo.__urlShortenerRepo instanceof MemoryRepository) {
    globalForRepo.__urlShortenerRepo.clear();
  }
  globalForRepo.__urlShortenerRepo = undefined;
}

export function setRepositoryForTesting(repo: StorageRepository | undefined): void {
  globalForRepo.__urlShortenerRepo = repo;
}
