import Link from 'next/link';
import { FileQuestion } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F4F6FA] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF4FF] text-[#2A5BD7]">
          <FileQuestion className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">Page not found</h1>
        <p className="mt-2 text-sm text-slate-600">
          The page you are looking for does not exist or may have been moved.
        </p>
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
