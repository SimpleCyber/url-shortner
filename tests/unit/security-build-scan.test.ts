import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT_DIR = process.cwd();

const SERVER_ONLY_ENV_NAMES = [
  'FIREBASE_PRIVATE_KEY',
  'FIREBASE_CLIENT_EMAIL',
  'IP_HASH_SALT',
  'WORKSPACE_SESSION_SECRET',
];

function collectFiles(dir: string, extensions?: string[]): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(fullPath, extensions));
    } else if (entry.isFile()) {
      if (!extensions || extensions.some((ext) => entry.name.endsWith(ext))) {
        results.push(fullPath);
      }
    }
  }
  return results;
}

describe('security and build hygiene scan', () => {
  it('verifies .gitignore excludes .env* while preserving .env.example', () => {
    const gitignore = fs.readFileSync(path.join(ROOT_DIR, '.gitignore'), 'utf8');
    const lines = gitignore.split(/\r?\n/).map((line) => line.trim());

    expect(lines).toContain('.env*');
    expect(lines).toContain('!.env.example');
  });

  it('verifies .env.example contains safe placeholders only and no live secrets', () => {
    const envExample = fs.readFileSync(path.join(ROOT_DIR, '.env.example'), 'utf8');

    expect(envExample).toContain('YOUR_PRIVATE_KEY_HERE');
    expect(envExample).toContain('your-project-id');
    expect(envExample).toContain('replace-with-random-64-char-hex-salt');
    expect(envExample).toContain('replace-with-random-64-char-hex-secret');

    // Must never contain real Firebase API keys or real private key material
    expect(envExample).not.toMatch(/AIza[0-9A-Za-z_-]{35}/);
    expect(envExample).toContain('NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=000000000000');
    expect(envExample).not.toMatch(/-----BEGIN [A-Z ]*PRIVATE KEY-----\\nMII/);
  });

  it('verifies src/frontend/** and non-API src/app/** never import backend or reference server secrets', () => {
    const frontendFiles = collectFiles(path.join(ROOT_DIR, 'src', 'frontend'), [
      '.ts',
      '.tsx',
    ]);
    const appFiles = collectFiles(path.join(ROOT_DIR, 'src', 'app'), ['.ts', '.tsx']).filter(
      (filePath) => {
        const rel = path.relative(path.join(ROOT_DIR, 'src', 'app'), filePath).replace(/\\/g, '/');
        return !rel.startsWith('api/') && !rel.startsWith('r/');
      },
    );

    const clientFacingFiles = [...frontendFiles, ...appFiles];
    expect(clientFacingFiles.length).toBeGreaterThan(0);

    for (const filePath of clientFacingFiles) {
      const content = fs.readFileSync(filePath, 'utf8');
      expect(content, `${filePath} must not import src/backend`).not.toMatch(
        /from\s+['"](?:@\/backend|\.\.?\/.*backend)/,
      );
      expect(content, `${filePath} must not import firebase-admin`).not.toContain(
        'firebase-admin',
      );
      for (const secretName of SERVER_ONLY_ENV_NAMES) {
        expect(content, `${filePath} must not reference ${secretName}`).not.toContain(
          secretName,
        );
      }
    }
  });

  it('verifies .next/static/** contains zero server secrets or firebase-admin code', () => {
    const nextStaticDir = path.join(ROOT_DIR, '.next', 'static');
    expect(fs.existsSync(nextStaticDir)).toBe(true);

    const staticFiles = collectFiles(nextStaticDir, ['.js', '.css', '.map']);
    expect(staticFiles.length).toBeGreaterThan(0);

    const forbiddenStrings = [
      ...SERVER_ONLY_ENV_NAMES,
      'BEGIN PRIVATE KEY',
      'firebase-admin',
    ];

    for (const filePath of staticFiles) {
      const content = fs.readFileSync(filePath, 'utf8');
      for (const forbidden of forbiddenStrings) {
        expect(content, `${filePath} leaked ${forbidden}`).not.toContain(forbidden);
      }
    }
  });
});
