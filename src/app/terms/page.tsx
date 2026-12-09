import { LegalPageLayout } from '@/frontend/components/LegalPageLayout';

export default function TermsPage() {
  return (
    <LegalPageLayout eyebrow="Legal" title="Terms of Use" updatedAt="December 2026">
      <section className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
        <h2 className="text-base font-semibold text-white">1. Acceptable Use</h2>
        <p className="mt-2 text-neutral-400">
          You may use LinkStudio to create short links, QR codes, UTM campaigns, and Link-in-Bio
          pages for lawful personal or business purposes. Creating links that distribute malware,
          phishing pages, spam, or illegal content is strictly prohibited and may result in
          immediate link deactivation.
        </p>
      </section>

      <section className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
        <h2 className="text-base font-semibold text-white">2. Link Controls &amp; Availability</h2>
        <p className="mt-2 text-neutral-400">
          You remain responsible for the destination URLs you shorten. LinkStudio provides
          expiration dates, password protection, and enable/disable toggles to help you control
          access to your links at any time.
        </p>
      </section>

      <section className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
        <h2 className="text-base font-semibold text-white">3. Account Security</h2>
        <p className="mt-2 text-neutral-400">
          You are responsible for safeguarding your account email and password. If you suspect
          unauthorized access, reset your password immediately from the login page.
        </p>
      </section>

      <section className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
        <h2 className="text-base font-semibold text-white">4. Service Modifications</h2>
        <p className="mt-2 text-neutral-400">
          LinkStudio is provided &ldquo;as is&rdquo; without warranties of uninterrupted uptime. We
          may update these terms or platform features over time to improve security, reliability,
          and compliance.
        </p>
      </section>
    </LegalPageLayout>
  );
}
