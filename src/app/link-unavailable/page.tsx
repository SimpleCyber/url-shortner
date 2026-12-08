import Link from 'next/link';
import { Link2Off } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function LinkUnavailablePage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const { reason } = await searchParams;

  const headline =
    reason === 'expired'
      ? 'This short link has expired'
      : reason === 'inactive'
        ? 'This short link is currently paused'
        : 'Short link not found';

  const description =
    reason === 'expired'
      ? 'The creator set an expiration date on this link that has passed.'
      : reason === 'inactive'
        ? 'The workspace owner temporarily disabled this short link.'
        : 'Double-check the URL you followed — this alias does not exist.';

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F4F6FA] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <Link2Off className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">{headline}</h1>
        <p className="mt-2 text-sm text-slate-600">{description}</p>
        <div className="mt-6 flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-xl bg-[#2A5BD7] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1E46B3]"
          >
            Go to Bitly Studio
          </Link>
        </div>
      </div>
    </div>
  );
}
