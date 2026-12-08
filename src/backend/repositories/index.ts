import { getStorageDriver } from '../config/env';
import { FirestoreAdminRepository } from './firestore-repository';
import { MemoryRepository } from './memory-repository';
import type { StorageRepository } from './types';

export * from './types';
export { FirestoreAdminRepository } from './firestore-repository';
export { MemoryRepository } from './memory-repository';

const globalForRepo = globalThis as unknown as {
  __urlShortenerRepo?: StorageRepository;
};

export function getRepository(): StorageRepository {
  const desiredDriver = getStorageDriver();

  if (
    globalForRepo.__urlShortenerRepo &&
    globalForRepo.__urlShortenerRepo.driver === desiredDriver
  ) {
    return globalForRepo.__urlShortenerRepo;
  }

  const repo: StorageRepository =
    desiredDriver === 'firestore'
      ? new FirestoreAdminRepository()
      : new MemoryRepository();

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
