import { LegalPageLayout } from '@/frontend/components/LegalPageLayout';

export default function PrivacyPage() {
  return (
    <LegalPageLayout eyebrow="Privacy" title="Privacy Policy" updatedAt="December 2026">
      <section className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
        <h2 className="text-base font-semibold text-white">1. Zero Raw Visitor IPs Stored</h2>
        <p className="mt-2 text-neutral-400">
          LinkStudio is designed for privacy-safe link analytics. When a visitor clicks a short link
          or Link-in-Bio button, their IP address is processed in memory with a server-side
          HMAC-SHA256 salt to compute an anonymous visitor hash and is immediately discarded. Raw
          visitor IP addresses are never written to Firestore or returned by any API.
        </p>
      </section>

      <section className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
        <h2 className="text-base font-semibold text-white">2. Telemetry Data Collected</h2>
        <p className="mt-2 text-neutral-400">
          To power 1d, 7d, and 30d engagement analytics, we record only: click timestamp,
          sanitized referrer hostname (stripping query tokens), parsed device type, operating system,
          browser family, UTM campaign parameters, coarse country header (when provided by the
          edge network), and the one-way salted IP hash.
        </p>
      </section>

      <section className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
        <h2 className="text-base font-semibold text-white">3. Account Information</h2>
        <p className="mt-2 text-neutral-400">
          When you create an account using Email and Password, your authentication credentials are
          managed securely by Firebase Authentication. We use your account identifier solely to
          isolate and persist your short links, QR codes, campaigns, and Link-in-Bio pages.
        </p>
      </section>

      <section className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
        <h2 className="text-base font-semibold text-white">4. Cookies &amp; Local Preferences</h2>
        <p className="mt-2 text-neutral-400">
          We use strictly necessary `HttpOnly` session cookies for request integrity and local
          browser storage for UI preferences such as Light/Dark theme selection. We do not sell
          data or run third-party advertising trackers.
        </p>
      </section>
    </LegalPageLayout>
  );
}
