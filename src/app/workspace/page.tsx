'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useWorkspace } from '@/frontend/hooks/use-workspace';
import { WorkspaceGate } from '@/frontend/components/WorkspaceGate';

export default function WorkspacePage() {
  const router = useRouter();
  const { workspace, isLoading } = useWorkspace();

  useEffect(() => {
    if (!isLoading && workspace) {
      router.replace('/');
    }
  }, [isLoading, workspace, router]);

  return <WorkspaceGate />;
}
