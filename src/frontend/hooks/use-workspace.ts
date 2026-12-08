'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { LOST_WORKSPACE_WARNING } from '@/shared/constants';
import type { WorkspaceDTO } from '@/shared/types';
import { apiClient, ApiClientError } from '@/frontend/lib/api-client';

interface WorkspaceContextValue {
  workspace: WorkspaceDTO | null;
  warning: string;
  isLoading: boolean;
  error: string | null;
  refreshWorkspace: () => Promise<void>;
  createWorkspace: (name: string) => Promise<WorkspaceDTO>;
  enterWorkspace: (name: string) => Promise<WorkspaceDTO>;
  ensureWorkspace: (uid: string) => Promise<WorkspaceDTO>;
  leaveWorkspace: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [workspace, setWorkspace] = useState<WorkspaceDTO | null>(null);
  const [warning, setWarning] = useState<string>(LOST_WORKSPACE_WARNING);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshWorkspace = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiClient.getCurrentWorkspace();
      setWorkspace(res.workspace);
      if (res.warning) {
        setWarning(res.warning);
      }
    } catch (err) {
      setWorkspace(null);
      setError(err instanceof Error ? err.message : 'Unable to load workspace');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshWorkspace();
  }, [refreshWorkspace]);

  const createWorkspace = useCallback(async (name: string): Promise<WorkspaceDTO> => {
    const res = await apiClient.createWorkspace(name);
    if (!res.workspace) {
      throw new Error('Workspace creation did not return a workspace.');
    }
    setWorkspace(res.workspace);
    if (res.warning) setWarning(res.warning);
    setError(null);
    return res.workspace;
  }, []);

  const enterWorkspace = useCallback(async (name: string): Promise<WorkspaceDTO> => {
    const res = await apiClient.enterWorkspace(name);
    if (!res.workspace) {
      throw new Error('Workspace entry did not return a workspace.');
    }
    setWorkspace(res.workspace);
    if (res.warning) setWarning(res.warning);
    setError(null);
    return res.workspace;
  }, []);

  const leaveWorkspace = useCallback(async () => {
    await apiClient.leaveWorkspace();
    setWorkspace(null);
    setError(null);
  }, []);

  const ensureWorkspace = useCallback(
    async (uid: string): Promise<WorkspaceDTO> => {
      if (workspace) return workspace;
      const cleanSeed = uid.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16) || 'default';
      const wsName = `ws-${cleanSeed}`;
      try {
        return await enterWorkspace(wsName);
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 404) {
          return await createWorkspace(wsName);
        }
        throw err;
      }
    },
    [workspace, enterWorkspace, createWorkspace],
  );

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      workspace,
      warning,
      isLoading,
      error,
      refreshWorkspace,
      createWorkspace,
      enterWorkspace,
      ensureWorkspace,
      leaveWorkspace,
    }),
    [
      workspace,
      warning,
      isLoading,
      error,
      refreshWorkspace,
      createWorkspace,
      enterWorkspace,
      ensureWorkspace,
      leaveWorkspace,
    ],
  );

  return React.createElement(WorkspaceContext.Provider, { value }, children);
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return ctx;
}
