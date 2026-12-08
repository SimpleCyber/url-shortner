import { Suspense } from 'react';
import { UnlockLinkView } from '@/frontend/components/UnlockLinkView';

export const dynamic = 'force-dynamic';

export default async function UnlockAliasPage({
  params,
}: {
  params: Promise<{ alias: string }>;
}) {
  const { alias } = await params;
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen w-full items-center justify-center bg-[#F4F6FA] px-4">
          <p className="text-sm font-medium text-slate-500">Loading unlock prompt...</p>
        </div>
      }
    >
      <UnlockLinkView alias={alias} />
    </Suspense>
  );
}
