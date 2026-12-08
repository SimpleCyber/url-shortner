# AGENT_README — Architecture, Conventions, Firestore Schema & Security Guide

This document is the authoritative architectural reference for coding agents and engineers working in `d:\Projects\url-shortner`.

---

## 1. Codebase Structure & Strict Backend/Frontend Separation

All source code lives inside one Next.js 15 (App Router) repository with explicit module boundaries:

```text
d:\Projects\url-shortner\
├── AGENT_README.md               # This architectural & operational guide
├── README.md                     # Project overview & quickstart
├── package.json                  # Runtime + test dependencies and scripts
├── tsconfig.json                 # Strict TS config with @/* -> ./src/*
├── next.config.ts                # serverExternalPackages: ['firebase-admin']
├── tailwind.config.ts            # Bitly-inspired light palette & design tokens
├── postcss.config.mjs
├── firebase.json                 # Firestore emulator (port 8080), rules & indexes
├── firestore.rules               # Least-privilege Firestore security rules
├── firestore.indexes.json        # Composite indexes for workspace & analytics queries
├── .env.example                  # Safe placeholder env template (ZERO real secrets)
├── .gitignore                    # Excludes .env* (except !.env.example), build, logs
└── src/
    ├── shared/                   # Pure isomorphic TypeScript + Zod contracts ONLY
    │   ├── constants.ts          # Limits, regexes, reserved aliases, warning copy
    │   ├── types.ts              # Shared DTOs & domain types (no Node/React/Firebase)
    │   └── validation.ts         # Normalization helpers & Zod schemas
    ├── backend/                  # Server-ONLY logic (NEVER imported by src/frontend)
    │   ├── config/
    │   │   └── env.ts            # Lazy env loader + production secret assertions
    │   ├── db/
    │   │   └── firestore-admin.ts# Lazy firebase-admin singleton (supports emulator)
    │   ├── repositories/
    │   │   ├── types.ts          # StorageRepository interface
    │   │   ├── firestore-repository.ts
    │   │   ├── memory-repository.ts
    │   │   └── index.ts          # Selects Firestore vs Memory driver
    │   └── services/
    │       ├── security.ts       # HMAC session cookies, scrypt, HMAC IP hashing, rate limit
    │       ├── telemetry.ts      # UA/OS/browser/device parser, referrer sanitizer, geo, UTM
    │       ├── workspace-service.ts
    │       ├── link-service.ts
    │       ├── qr-service.ts
    │       ├── campaign-service.ts
    │       ├── bio-service.ts
    │       └── analytics-service.ts
    ├── frontend/                 # Client UI, hooks, API client (NEVER imports src/backend)
    │   ├── lib/
    │   │   ├── api-client.ts     # Typed fetch wrappers for /api/*
    │   │   └── firebase-client.ts# Optional public Firebase Web SDK init (NEXT_PUBLIC_*)
    │   ├── hooks/
    │   │   └── use-workspace.ts
    │   └── components/           # Responsive Bitly-inspired UI components
    └── app/                      # Next.js App Router entrypoints (thin wrappers)
        ├── globals.css
        ├── layout.tsx
        ├── page.tsx
        ├── links/page.tsx
        ├── qr/page.tsx
        ├── campaigns/page.tsx
        ├── bio/page.tsx
        ├── bio/[slug]/page.tsx
        ├── analytics/page.tsx
        ├── settings/page.tsx
        ├── unlock/[alias]/page.tsx
        ├── link-unavailable/page.tsx
        ├── r/[alias]/route.ts    # Canonical short-link redirect + telemetry handler
        └── api/                  # Thin HTTP handlers delegating to src/backend/services/*
```

### Non-Negotiable Boundary Rules

1. **`src/shared/**`**: Must remain pure TypeScript + `zod`. Never import `firebase-admin`, Node `crypto`, `fs`, `react`, or environment secrets here.
2. **`src/frontend/**` & `'use client'` files**: Must **NEVER** import from `src/backend/**` or read server-only env vars (`FIREBASE_PRIVATE_KEY`, `FIREBASE_CLIENT_EMAIL`, `IP_HASH_SALT`, `WORKSPACE_SESSION_SECRET`). Browser code communicates strictly through `/api/*` HTTP endpoints and `/r/[alias]`.
3. **`src/app/api/**` & `src/app/r/[alias]/route.ts`**: Thin HTTP adapters only. They validate inputs with `src/shared/validation.ts`, call `src/backend/services/*`, and map domain errors to HTTP status codes. They **MUST** export:
   ```ts
   export const runtime = 'nodejs';
   export const dynamic = 'force-dynamic';
   ```
4. **`next.config.ts`**: Must keep `serverExternalPackages: ['firebase-admin']` so Next.js does not bundle `firebase-admin` into browser/edge chunks.
5. **Canonical Route Namespaces**:
   - Short links always resolve at `/r/[alias]` (`{origin}/r/{alias}`), eliminating collisions with application routes (`/links`, `/qr`, `/campaigns`, `/bio`, `/analytics`, `/settings`, `/unlock`, `/api`).
   - Public link-in-bio pages resolve at `/bio/[slug]`.
   - Password-protected short links redirect via `307` to `/unlock/[alias]` (never exposing `destinationUrl` prior to unlock).

---

## 2. Coding Conventions

- **TypeScript Strict Mode**: `"strict": true` in `tsconfig.json`. Avoid `any`; use explicit interfaces from `src/shared/types.ts` and Zod inference from `src/shared/validation.ts`.
- **Clean-Room Implementation**: All core logic (alias generation, UA parsing, UTM merging, rate limiting, Firestore transactions, analytics aggregation, UI components) is implemented cleanly from scratch. Do not copy code from third-party URL shorteners.
- **Case & Slug Consistency**:
  - Workspace display names are `3..50` characters. `normalizeWorkspaceName()` trims, lowercases, replaces non-alphanumeric runs with `-`, and trims leading/trailing hyphens to match `/^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/`.
  - Auto-generated aliases are 7-character lowercase Base36 (`[a-z0-9]{7}`). Custom aliases match `/^[a-z0-9_-]{3,40}$/` (lowercased on input and lookup) and exclude `RESERVED_ALIASES`.
  - Bio slugs match `/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/` and exclude `RESERVED_ALIASES`.
- **URL Safety**: Only `http:` and `https:` URLs (max 2048 chars) are accepted for destinations and QR targets (`javascript:`, `data:`, `file:`, `vbscript:` are always rejected).
- **Lazy Environment Loading**: Read `process.env` lazily inside server functions so `next build` succeeds cleanly without live Firebase credentials or `.env.local`.

---

## 3. Future-Scalable Firestore Database Schema

The Firestore data model separates O(1) lookup/uniqueness index documents from workspace-owned entities and append-only telemetry:

1. **`workspaces/{workspaceId}`**
   - Fields: `{ id, name, normalizedName, createdAt, updatedAt, schemaVersion: 1 }`
   - Future hooks: `ownerUid?`, `plan?`, `customDomains?`, `retentionDays?`.
2. **`workspaceNames/{normalizedName}`**
   - Fields: `{ workspaceId, normalizedName, createdAt }`
   - Enforces atomic global workspace-name uniqueness inside Firestore transactions (`tx.get` + `tx.create`), rejecting duplicates with `409 Conflict`.
3. **`links/{linkId}`**
   - Fields: `{ id, workspaceId, alias, destinationUrl, title, campaignId, utmDefaults, expiresAt, passwordHash, qrEnabled, qrConfig, isActive, clickCount, createdAt, updatedAt }`
   - `passwordHash` is stored strictly server-side and stripped when mapping to `LinkDTO` (exposed only as `hasPassword: boolean`).
4. **`aliases/{alias}`**
   - Fields: `{ alias, linkId, workspaceId, destinationUrl, expiresAt, passwordHash, isActive, campaignId, utmDefaults }`
   - Enables **O(1) redirect lookup** on `GET /r/[alias]` without cross-collection queries. Synchronized transactionally with `links/{linkId}` on create, update, and delete.
5. **`campaigns/{campaignId}`**
   - Fields: `{ id, workspaceId, name, description, defaultUtm, linkCount, clickCount, createdAt, updatedAt }`
   - Atomically tracks `linkCount` and `clickCount` via transactions/increments.
6. **`bioPages/{bioId}`**
   - Fields: `{ id, workspaceId, slug, title, bio, theme, accentColor, items, viewCount, createdAt, updatedAt }`
   - `items`: `Array<{ id, label, url, linkId?, order, isActive, clickCount }>`.
7. **`bioSlugs/{slug}`**
   - Fields: `{ slug, bioId, workspaceId, createdAt }`
   - Enforces atomic global bio-slug uniqueness and O(1) resolution for `/bio/[slug]`.
8. **`clickEvents/{eventId}`**
   - Fields: `{ id, workspaceId, linkId?, alias?, campaignId?, bioPageId?, bioItemId?, timestamp, dayKey, referrerHost, device, os, browser, utm, coarseGeo, ipHash }`
   - Append-only privacy-safe telemetry stream partitioned by `workspaceId` and `timestamp`.

### Composite Indexes (`firestore.indexes.json`)
- `links`: `(workspaceId ASC, createdAt DESC)` and `(workspaceId ASC, campaignId ASC, createdAt DESC)`
- `campaigns`: `(workspaceId ASC, createdAt DESC)`
- `clickEvents`: `(workspaceId ASC, timestamp ASC)`, `(workspaceId ASC, linkId ASC, timestamp ASC)`, `(workspaceId ASC, campaignId ASC, timestamp ASC)`

---

## 4. Firestore Security Rules (`firestore.rules`)

`firestore.rules` follows a **default-deny, least-privilege** model:

- **Default fallback**: `match /{document=**} { allow read, write: if false; }`
- **Server-only collections** (`workspaces`, `workspaceNames`, `links`, `aliases`, `bioSlugs`, `clickEvents`):
  - `allow read, write: if false;` for all direct client SDK traffic.
  - Why: `links` and `aliases` store `passwordHash`; `clickEvents` contains `ipHash` telemetry and must only be written by trusted redirect/unlock handlers; `workspaceNames` and `bioSlugs` enforce atomic uniqueness invariants via the Admin SDK.
- **Future-ready workspace-scoped collections** (`campaigns`, `bioPages`):
  - `read`, `create`, `delete` require `request.auth != null && request.auth.token.workspaceId == <doc>.workspaceId`.
  - `update` additionally enforces `request.resource.data.workspaceId == resource.data.workspaceId` so a client cannot reassign ownership to another workspace.

---

## 5. Privacy, Security & Data Regulations

1. **Zero Raw IP Persistence**:
   - Raw client IPs extracted from `x-forwarded-for` or `x-real-ip` are passed directly into `HMAC-SHA256(IP_HASH_SALT, rawIp)` (truncated to 32 hex chars, or `'anonymous'` if absent).
   - Raw IPs are **never** stored in Firestore, written to logs, or returned in API responses.
2. **Coarse Geolocation Only**:
   - Derived solely from CDN/proxy country headers (`x-vercel-ip-country`, `cf-ipcountry`, `x-country-code`), normalized to a 2-letter uppercase country code or `'Unknown'`.
3. **Referrer Sanitization**:
   - `Referer` headers are parsed with `new URL()` and reduced strictly to lowercase `hostname` (or `'direct'`), stripping paths and query strings that may contain sensitive tokens or PII.
4. **Password Hashing & Session Security**:
   - Link passwords use Node `crypto.scryptSync` with a 16-byte random salt (`scrypt$<saltHex>$<hashHex>`) and `crypto.timingSafeEqual`.
   - Workspace access uses an `HttpOnly`, `SameSite=Lax`, `Path=/` (`Secure` in production) cookie (`ws_session`) signed with HMAC-SHA256 (`WORKSPACE_SESSION_SECRET`).
5. **Rate Limiting**:
   - Sliding-window rate limiting protects `POST /api/links/unlock`, `POST /api/workspaces`, and `POST /api/workspaces/enter` against brute-force password guessing and workspace enumeration.
6. **Lost-Workspace Warning (R2)**:
   - Because workspaces are entered by unique name alone with no email/password recovery, the UI prominently displays `LOST_WORKSPACE_WARNING` on workspace creation, workspace entry, and inside active workspace headers/settings.

---

## 6. Environment Setup (`.env.example` & `.env.local`)

- **Never commit `.env`, `.env.local`, or any service account JSON.** `.gitignore` blocks `.env*` while keeping `!.env.example`.
- Copy `.env.example` to `.env.local` for local development against Firebase project `mychatapp-d76ff`:
  1. Populate `NEXT_PUBLIC_FIREBASE_*` with the public Firebase Web SDK values for `mychatapp-d76ff`.
  2. Download a Firebase Admin SDK service account key from Firebase Console -> Project Settings -> Service Accounts (keep it strictly outside git) and set `FIREBASE_PROJECT_ID=mychatapp-d76ff`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` (preserving `\n` escapes inside quotes).
  3. Generate strong 32+ byte random secrets for `IP_HASH_SALT` and `WORKSPACE_SESSION_SECRET`.
- For **local offline development without live Firebase credentials**, either:
  - Set `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080` and run the Firestore emulator, or
  - Set `APP_STORAGE_DRIVER=memory` (non-production only).
- In `NODE_ENV === 'production'`, `IP_HASH_SALT`, `WORKSPACE_SESSION_SECRET`, and valid Firestore credentials are strictly required; the server refuses to fall back to in-memory storage or default test secrets.

---

## 7. Local Emulator & Verification Workflow

Automated tests **never** touch live project `mychatapp-d76ff`. They run against either the in-memory driver or the offline `demo-url-shortner` Firestore Emulator:

- **Typecheck**: `npm run typecheck` (`tsc --noEmit`)
- **Production Build**: `npm run build` (`next build`)
- **Unit Tests**: `npm run test:unit` (`vitest run tests/unit`)
- **Firestore Emulator Rules & Integration Tests**: `npm run test:emulator`
  - Runs `firebase emulators:exec --only firestore --project demo-url-shortner "npx vitest run --no-file-parallelism tests/rules tests/integration"`
  - Sequential execution prevents race conditions during `clearFirestore()` between test cases.
- **Responsive E2E Tests**: `npm run test:e2e` (`playwright test`)
  - Validates desktop (`1280x800`) and mobile (`375x812`) viewports, zero horizontal overflow, and full end-to-end user flows.
