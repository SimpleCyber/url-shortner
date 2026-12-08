export type StorageDriver = 'firestore' | 'memory';

export class EnvironmentConfigError extends Error {
  readonly statusCode = 500;
  readonly code = 'CONFIGURATION_ERROR';

  constructor(message: string) {
    super(message);
    this.name = 'EnvironmentConfigError';
  }
}

const DEV_FALLBACK_IP_HASH_SALT = 'dev-only-ip-hash-salt-not-for-production-use';
const DEV_FALLBACK_SESSION_SECRET = 'dev-only-workspace-session-secret-not-for-production';

export function isProductionEnv(): boolean {
  return process.env.NODE_ENV === 'production';
}

export function normalizePrivateKey(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  return trimmed.replace(/\\n/g, '\n');
}

export function getFirestoreEmulatorHost(): string | undefined {
  const host = process.env.FIRESTORE_EMULATOR_HOST?.trim();
  return host ? host : undefined;
}

export function hasFirebaseAdminCredentials(): boolean {
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY);
  return Boolean(projectId && clientEmail && privateKey);
}

export function getStorageDriver(): StorageDriver {
  const explicit = process.env.APP_STORAGE_DRIVER?.trim().toLowerCase();
  const emulatorHost = getFirestoreEmulatorHost();
  const hasCreds = hasFirebaseAdminCredentials();

  if (explicit) {
    if (explicit === 'memory') {
      if (isProductionEnv()) {
        throw new EnvironmentConfigError(
          'APP_STORAGE_DRIVER=memory is not allowed in production. Configure Firestore credentials or FIRESTORE_EMULATOR_HOST.',
        );
      }
      return 'memory';
    }
    if (explicit === 'firestore') {
      if (isProductionEnv() && !emulatorHost && !hasCreds) {
        throw new EnvironmentConfigError(
          'APP_STORAGE_DRIVER=firestore requires FIRESTORE_EMULATOR_HOST or Firebase Admin credentials in production.',
        );
      }
      return 'firestore';
    }
    throw new EnvironmentConfigError(
      `Invalid APP_STORAGE_DRIVER "${explicit}". Expected "firestore" or "memory".`,
    );
  }

  if (emulatorHost || hasCreds) {
    return 'firestore';
  }

  if (isProductionEnv()) {
    throw new EnvironmentConfigError(
      'Missing database configuration in production. Configure FIREBASE_PROJECT_ID/FIREBASE_CLIENT_EMAIL/FIREBASE_PRIVATE_KEY or FIRESTORE_EMULATOR_HOST.',
    );
  }

  return 'memory';
}

export interface FirebaseAdminEnvConfig {
  projectId: string;
  clientEmail?: string;
  privateKey?: string;
  emulatorHost?: string;
}

export function getFirebaseAdminEnvConfig(): FirebaseAdminEnvConfig {
  const emulatorHost = getFirestoreEmulatorHost();
  const projectId =
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
    (emulatorHost ? 'demo-url-shortner' : '');

  if (!projectId) {
    throw new EnvironmentConfigError(
      'FIREBASE_PROJECT_ID (or NEXT_PUBLIC_FIREBASE_PROJECT_ID) is required to initialize Firestore Admin.',
    );
  }

  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim() || undefined;
  const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY);

  if (!emulatorHost && (!clientEmail || !privateKey)) {
    throw new EnvironmentConfigError(
      'FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY are required when FIRESTORE_EMULATOR_HOST is not set.',
    );
  }

  return {
    projectId,
    clientEmail,
    privateKey,
    emulatorHost,
  };
}

export function getIpHashSalt(): string {
  const salt = process.env.IP_HASH_SALT?.trim();
  if (salt) return salt;
  if (isProductionEnv()) {
    throw new EnvironmentConfigError('IP_HASH_SALT must be configured in production.');
  }
  return DEV_FALLBACK_IP_HASH_SALT;
}

export function getWorkspaceSessionSecret(): string {
  const secret = process.env.WORKSPACE_SESSION_SECRET?.trim();
  if (secret) return secret;
  if (isProductionEnv()) {
    throw new EnvironmentConfigError(
      'WORKSPACE_SESSION_SECRET must be configured in production.',
    );
  }
  return DEV_FALLBACK_SESSION_SECRET;
}

export function getPublicAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL?.trim() || 'http://localhost:3000';
}
