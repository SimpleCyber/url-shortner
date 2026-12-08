import { Suspense } from 'react';
import { AppShell } from '@/frontend/components/AppShell';
import { AnalyticsDashboard } from '@/frontend/components/AnalyticsDashboard';

export default function AnalyticsPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading analytics...
          </div>
        }
      >
        <AnalyticsDashboard />
      </Suspense>
    </AppShell>
  );
}
