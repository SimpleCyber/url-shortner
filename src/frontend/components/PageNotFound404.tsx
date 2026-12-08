'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

export function PageNotFound404({
  backHref = '/',
  backLabel = 'Go back',
}: {
  backHref?: string;
  backLabel?: string;
}) {
  const router = useRouter();

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[#FBF7EE] px-4 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.png"
        alt="LinkStudio"
        className="h-12 w-12 object-contain"
      />
      <p className="mt-4 text-sm font-bold text-[#111111]">
        404 · Page not found
      </p>
      <p className="mt-1 text-xs text-neutral-500">
        This page does not exist or you don&apos;t have access to view it.
      </p>
      <div className="mt-5 flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#111111] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#111111] transition hover:bg-neutral-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{backLabel}</span>
        </button>
        <Link
          href={backHref}
          className="rounded-md bg-[#111111] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#262626]"
        >
          Home
        </Link>
      </div>
    </div>
  );
}
