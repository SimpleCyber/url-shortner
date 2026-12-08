import { Suspense } from 'react';
import { AppShell } from '@/frontend/components/AppShell';
import { LinksManager } from '@/frontend/components/LinksManager';

export default function LinksPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading links...
          </div>
        }
      >
        <LinksManager />
      </Suspense>
    </AppShell>
  );
}
