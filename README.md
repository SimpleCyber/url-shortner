# Bitly-Inspired URL Shortener & Campaign Suite

A modular, production-ready Next.js 15 + TypeScript + Tailwind CSS + Firebase Firestore web application for creating and managing short links, QR codes, UTM campaigns, link-in-bio pages, and privacy-safe click analytics inside unique name-accessed workspaces.

> **For Agents & Engineers:** Read [`AGENT_README.md`](./AGENT_README.md) for the complete architecture, strict backend/frontend separation rules, Firestore database schema, security rules, privacy regulations, `.env` setup, and testing workflow.

---

## Tech Stack

- **Framework**: Next.js 15 (App Router), React 19, TypeScript 5
- **Styling & Icons**: Tailwind CSS 3.4, `lucide-react`
- **Backend & Database**: Firebase Admin SDK (`firebase-admin`) + Cloud Firestore (with in-memory adapter for local offline tests)
- **Validation & QR**: `zod`, `qrcode`
- **Verification**: Vitest, `@firebase/rules-unit-testing`, Firebase Firestore Emulator, Playwright

---

## Key Features

- **Unique Name-Only Workspace Access (R2)**: Anyone can create a workspace with a unique normalized name and enter it using its unique name alone — paired with prominent, persistent warnings that losing the workspace name means permanently losing access to its data.
- **Short Link Engine & Bulk Creation (R3)**: Auto-generated 7-character Base36 aliases or custom aliases (`/r/[alias]`), optional expiration dates, optional scrypt-hashed password protection (`/unlock/[alias]`), and multi-line/CSV bulk link creation.
- **QR Code Studio (R3)**: Generate and download customizable SVG and PNG QR codes (`fgColor`, `bgColor`, `size`).
- **UTM & Campaign Tracking (R3)**: Reusable campaign presets that automatically merge default and inbound UTM parameters on redirect.
- **Link-in-Bio Pages (R3)**: Customizable public pages (`/bio/[slug]`) with themes, accent colors, view counters, and tracked item clicks.
- **Privacy-Safe Visitor Telemetry & Analytics (R4)**: Captures timestamp, sanitized referrer hostname, device/OS/browser, UTM parameters, coarse country geo, and HMAC-SHA256 hashed IP (`ipHash`) — **never storing raw IP addresses** — with `1d` / `7d` / `30d` time-series and breakdowns.

---

## Quickstart

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   ```bash
   cp .env.example .env.local
   ```

   Populate `.env.local` with your Firebase Web & Admin SDK credentials (or set `APP_STORAGE_DRIVER=memory` / `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080` for local offline development). Never commit `.env.local` or real keys. See [`AGENT_README.md`](./AGENT_README.md#6-environment-setup-envexample--envlocal) for full details.

3. **Run development server**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`.

---

## Available Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production Next.js bundle |
| `npm run start` | Start production Next.js server |
| `npm run lint` | Run ESLint non-interactively (`next lint`) |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run test:unit` | Run unit tests (`tests/unit`) |
| `npm run test:emulator` | Run Firestore rules & integration tests inside Firebase Emulator |
| `npm run test:e2e` | Run Playwright responsive desktop & mobile E2E tests |
