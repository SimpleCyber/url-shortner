import fs from 'node:fs';
import path from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

const PROJECT_ID = 'demo-url-shortner';

const SERVER_ONLY_COLLECTIONS = [
  'workspaces',
  'workspaceNames',
  'links',
  'aliases',
  'bioSlugs',
  'clickEvents',
] as const;

const ALL_COLLECTIONS = [
  ...SERVER_ONLY_COLLECTIONS,
  'campaigns',
  'bioPages',
] as const;

function parseEmulatorHost(): { host: string; port: number } {
  const raw = process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080';
  const [host, portStr] = raw.split(':');
  return {
    host: host || '127.0.0.1',
    port: Number(portStr) || 8080,
  };
}

describe('Firestore security rules', () => {
  let testEnv: RulesTestEnvironment;

  beforeAll(async () => {
    const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
    const { host, port } = parseEmulatorHost();
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        host,
        port,
        rules,
      },
    });
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();

      await setDoc(doc(db, 'workspaces', 'ws-a'), {
        id: 'ws-a',
        name: 'Workspace A',
        normalizedName: 'workspace-a',
      });
      await setDoc(doc(db, 'workspaceNames', 'workspace-a'), {
        workspaceId: 'ws-a',
        normalizedName: 'workspace-a',
      });
      await setDoc(doc(db, 'links', 'link-a'), {
        id: 'link-a',
        workspaceId: 'ws-a',
        alias: 'alpha12',
        destinationUrl: 'https://example.com',
        passwordHash: 'scrypt$salt$hash',
      });
      await setDoc(doc(db, 'aliases', 'alpha12'), {
        alias: 'alpha12',
        linkId: 'link-a',
        workspaceId: 'ws-a',
        destinationUrl: 'https://example.com',
        passwordHash: 'scrypt$salt$hash',
      });
      await setDoc(doc(db, 'bioSlugs', 'slug-a'), {
        slug: 'slug-a',
        bioId: 'bio-a',
        workspaceId: 'ws-a',
      });
      await setDoc(doc(db, 'clickEvents', 'evt-a'), {
        id: 'evt-a',
        workspaceId: 'ws-a',
        linkId: 'link-a',
        ipHash: '0123456789abcdef0123456789abcdef',
      });

      await setDoc(doc(db, 'campaigns', 'camp-a'), {
        id: 'camp-a',
        workspaceId: 'ws-a',
        name: 'Campaign A',
      });
      await setDoc(doc(db, 'campaigns', 'camp-b'), {
        id: 'camp-b',
        workspaceId: 'ws-b',
        name: 'Campaign B',
      });

      await setDoc(doc(db, 'bioPages', 'bio-a'), {
        id: 'bio-a',
        workspaceId: 'ws-a',
        slug: 'slug-a',
        title: 'Bio A',
      });
      await setDoc(doc(db, 'bioPages', 'bio-b'), {
        id: 'bio-b',
        workspaceId: 'ws-b',
        slug: 'slug-b',
        title: 'Bio B',
      });
    });
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  it('denies unauthenticated reads and writes on all 8 collections', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();

    const existingIds: Record<(typeof ALL_COLLECTIONS)[number], string> = {
      workspaces: 'ws-a',
      workspaceNames: 'workspace-a',
      links: 'link-a',
      aliases: 'alpha12',
      bioSlugs: 'slug-a',
      clickEvents: 'evt-a',
      campaigns: 'camp-a',
      bioPages: 'bio-a',
    };

    for (const colName of ALL_COLLECTIONS) {
      const existingRef = doc(anonDb, colName, existingIds[colName]);
      const newRef = doc(anonDb, colName, 'unauth-new');

      await assertFails(getDoc(existingRef));
      await assertFails(getDocs(collection(anonDb, colName)));
      await assertFails(setDoc(newRef, { workspaceId: 'ws-a', test: true }));
      await assertFails(updateDoc(existingRef, { tampered: true }));
      await assertFails(deleteDoc(existingRef));
    }
  });

  it('denies authenticated direct client reads and writes on all server-only collections', async () => {
    const wsADb = testEnv
      .authenticatedContext('user-a', { workspaceId: 'ws-a' })
      .firestore();

    const existingIds: Record<(typeof SERVER_ONLY_COLLECTIONS)[number], string> = {
      workspaces: 'ws-a',
      workspaceNames: 'workspace-a',
      links: 'link-a',
      aliases: 'alpha12',
      bioSlugs: 'slug-a',
      clickEvents: 'evt-a',
    };

    for (const colName of SERVER_ONLY_COLLECTIONS) {
      const existingRef = doc(wsADb, colName, existingIds[colName]);
      const newRef = doc(wsADb, colName, 'auth-new');

      await assertFails(getDoc(existingRef));
      await assertFails(
        getDocs(query(collection(wsADb, colName), where('workspaceId', '==', 'ws-a'))),
      );
      await assertFails(setDoc(newRef, { workspaceId: 'ws-a', test: true }));
      await assertFails(updateDoc(existingRef, { name: 'Hacked' }));
      await assertFails(deleteDoc(existingRef));
    }
  });

  it('allows ws-a to read, create, update, and delete its own campaigns and bioPages', async () => {
    const wsADb = testEnv
      .authenticatedContext('user-a', { workspaceId: 'ws-a' })
      .firestore();

    // Campaigns CRUD for own workspace
    await assertSucceeds(getDoc(doc(wsADb, 'campaigns', 'camp-a')));
    await assertSucceeds(
      getDocs(query(collection(wsADb, 'campaigns'), where('workspaceId', '==', 'ws-a'))),
    );
    await assertSucceeds(
      setDoc(doc(wsADb, 'campaigns', 'camp-a-2'), {
        id: 'camp-a-2',
        workspaceId: 'ws-a',
        name: 'Campaign A2',
      }),
    );
    await assertSucceeds(
      updateDoc(doc(wsADb, 'campaigns', 'camp-a'), {
        workspaceId: 'ws-a',
        name: 'Campaign A Updated',
      }),
    );
    await assertSucceeds(deleteDoc(doc(wsADb, 'campaigns', 'camp-a-2')));

    // BioPages CRUD for own workspace
    await assertSucceeds(getDoc(doc(wsADb, 'bioPages', 'bio-a')));
    await assertSucceeds(
      getDocs(query(collection(wsADb, 'bioPages'), where('workspaceId', '==', 'ws-a'))),
    );
    await assertSucceeds(
      setDoc(doc(wsADb, 'bioPages', 'bio-a-2'), {
        id: 'bio-a-2',
        workspaceId: 'ws-a',
        slug: 'slug-a-2',
        title: 'Bio A2',
      }),
    );
    await assertSucceeds(
      updateDoc(doc(wsADb, 'bioPages', 'bio-a'), {
        workspaceId: 'ws-a',
        title: 'Bio A Updated',
      }),
    );
    await assertSucceeds(deleteDoc(doc(wsADb, 'bioPages', 'bio-a-2')));
  });

  it('denies cross-workspace access and workspaceId tampering on campaigns and bioPages', async () => {
    const wsADb = testEnv
      .authenticatedContext('user-a', { workspaceId: 'ws-a' })
      .firestore();

    // Cross-workspace campaigns denied
    await assertFails(getDoc(doc(wsADb, 'campaigns', 'camp-b')));
    await assertFails(
      setDoc(doc(wsADb, 'campaigns', 'camp-b-forged'), {
        id: 'camp-b-forged',
        workspaceId: 'ws-b',
        name: 'Forged Campaign',
      }),
    );
    await assertFails(
      updateDoc(doc(wsADb, 'campaigns', 'camp-b'), { name: 'Cross-Tenant Tamper' }),
    );
    await assertFails(deleteDoc(doc(wsADb, 'campaigns', 'camp-b')));

    // Cross-workspace bioPages denied
    await assertFails(getDoc(doc(wsADb, 'bioPages', 'bio-b')));
    await assertFails(
      setDoc(doc(wsADb, 'bioPages', 'bio-b-forged'), {
        id: 'bio-b-forged',
        workspaceId: 'ws-b',
        slug: 'forged',
        title: 'Forged Bio',
      }),
    );
    await assertFails(
      updateDoc(doc(wsADb, 'bioPages', 'bio-b'), { title: 'Cross-Tenant Tamper' }),
    );
    await assertFails(deleteDoc(doc(wsADb, 'bioPages', 'bio-b')));

    // WorkspaceId tampering on own documents denied
    await assertFails(
      updateDoc(doc(wsADb, 'campaigns', 'camp-a'), { workspaceId: 'ws-b' }),
    );
    await assertFails(
      updateDoc(doc(wsADb, 'bioPages', 'bio-a'), { workspaceId: 'ws-b' }),
    );
  });
});
