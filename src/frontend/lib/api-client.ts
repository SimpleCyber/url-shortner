import type {
  AnalyticsSummaryDTO,
  AnalyticsWindow,
  ApiErrorResponse,
  BioPageDTO,
  BulkCreateLinksInput,
  BulkCreateLinksResponse,
  CampaignDTO,
  CreateCampaignInput,
  CreateLinkInput,
  LinkDTO,
  PublicBioPageDTO,
  UpdateCampaignInput,
  UpdateLinkInput,
  UpsertBioPageInput,
  UtmParams,
  WorkspaceResponse,
} from '@/shared/types';
import { DEFAULT_QR_CONFIG } from '@/shared/constants';

export class ApiClientError extends Error {
  status: number;
  code?: string;
  details?: unknown;

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  let payload: unknown = null;
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    payload = await response.json().catch(() => null);
  }

  if (!response.ok) {
    const errBody = (payload ?? {}) as Partial<ApiErrorResponse>;
    throw new ApiClientError(
      errBody.error || `Request failed with status ${response.status}`,
      response.status,
      errBody.code,
      errBody.details,
    );
  }

  return payload as T;
}

export const apiClient = {
  // Workspaces
  getCurrentWorkspace(): Promise<WorkspaceResponse> {
    return requestJson<WorkspaceResponse>('/api/workspaces/current', {
      method: 'GET',
      cache: 'no-store',
    });
  },

  createWorkspace(name: string): Promise<WorkspaceResponse> {
    return requestJson<WorkspaceResponse>('/api/workspaces', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  },

  enterWorkspace(name: string): Promise<WorkspaceResponse> {
    return requestJson<WorkspaceResponse>('/api/workspaces/enter', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  },

  leaveWorkspace(): Promise<{ ok: boolean }> {
    return requestJson<{ ok: boolean }>('/api/workspaces/leave', {
      method: 'POST',
    });
  },

  // Links
  listLinks(params?: { q?: string; campaignId?: string }): Promise<{ links: LinkDTO[] }> {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.campaignId) qs.set('campaignId', params.campaignId);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<{ links: LinkDTO[] }>(`/api/links${suffix}`, {
      method: 'GET',
      cache: 'no-store',
    });
  },

  createLink(input: CreateLinkInput): Promise<{ link: LinkDTO }> {
    return requestJson<{ link: LinkDTO }>('/api/links', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateLink(linkId: string, input: UpdateLinkInput): Promise<{ link: LinkDTO }> {
    return requestJson<{ link: LinkDTO }>(`/api/links/${encodeURIComponent(linkId)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  deleteLink(linkId: string): Promise<{ ok: boolean }> {
    return requestJson<{ ok: boolean }>(`/api/links/${encodeURIComponent(linkId)}`, {
      method: 'DELETE',
    });
  },

  bulkCreateLinks(input: BulkCreateLinksInput): Promise<BulkCreateLinksResponse> {
    return requestJson<BulkCreateLinksResponse>('/api/links/bulk', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  unlockLink(input: {
    alias: string;
    password: string;
    utm?: UtmParams;
  }): Promise<{ destinationUrl: string }> {
    return requestJson<{ destinationUrl: string }>('/api/links/unlock', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  // QR
  buildQrUrl(params: {
    target: string;
    format?: 'svg' | 'png';
    fg?: string;
    bg?: string;
    size?: number;
    download?: boolean;
  }): string {
    const qs = new URLSearchParams({
      target: params.target,
      format: params.format ?? 'svg',
      fg: params.fg ?? DEFAULT_QR_CONFIG.fgColor,
      bg: params.bg ?? DEFAULT_QR_CONFIG.bgColor,
      size: String(params.size ?? DEFAULT_QR_CONFIG.size),
    });
    if (params.download) {
      qs.set('download', '1');
    }
    return `/api/qr?${qs.toString()}`;
  },

  // Campaigns
  listCampaigns(): Promise<{ campaigns: CampaignDTO[] }> {
    return requestJson<{ campaigns: CampaignDTO[] }>('/api/campaigns', {
      method: 'GET',
      cache: 'no-store',
    });
  },

  createCampaign(input: CreateCampaignInput): Promise<{ campaign: CampaignDTO }> {
    return requestJson<{ campaign: CampaignDTO }>('/api/campaigns', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateCampaign(
    campaignId: string,
    input: UpdateCampaignInput,
  ): Promise<{ campaign: CampaignDTO }> {
    return requestJson<{ campaign: CampaignDTO }>(
      `/api/campaigns/${encodeURIComponent(campaignId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(input),
      },
    );
  },

  deleteCampaign(campaignId: string): Promise<{ ok: boolean }> {
    return requestJson<{ ok: boolean }>(
      `/api/campaigns/${encodeURIComponent(campaignId)}`,
      {
        method: 'DELETE',
      },
    );
  },

  // Bio Pages
  getWorkspaceBio(): Promise<{ bioPage: BioPageDTO | null; bioPages?: BioPageDTO[] }> {
    return requestJson<{ bioPage: BioPageDTO | null; bioPages?: BioPageDTO[] }>('/api/bio', {
      method: 'GET',
      cache: 'no-store',
    });
  },

  deleteWorkspaceBio(bioId: string): Promise<{ ok: boolean }> {
    return requestJson<{ ok: boolean }>(`/api/bio?bioId=${encodeURIComponent(bioId)}`, {
      method: 'DELETE',
    });
  },

  upsertWorkspaceBio(input: UpsertBioPageInput): Promise<{ bioPage: BioPageDTO }> {
    return requestJson<{ bioPage: BioPageDTO }>('/api/bio', {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  },

  async uploadAvatar(file: File): Promise<{ url: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/upload/avatar', {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });
    const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string; code?: string };
    if (!res.ok || !data.url) {
      throw new ApiClientError(data.error || 'Failed to upload avatar.', res.status, data.code);
    }
    return { url: data.url };
  },

  getPublicBio(slug: string): Promise<{ bioPage: PublicBioPageDTO }> {
    return requestJson<{ bioPage: PublicBioPageDTO }>(
      `/api/bio/${encodeURIComponent(slug)}`,
      {
        method: 'GET',
        cache: 'no-store',
      },
    );
  },

  // Analytics
  getAnalytics(params?: {
    window?: AnalyticsWindow;
    linkId?: string;
    campaignId?: string;
  }): Promise<AnalyticsSummaryDTO> {
    const qs = new URLSearchParams();
    if (params?.window) qs.set('window', params.window);
    if (params?.linkId) qs.set('linkId', params.linkId);
    if (params?.campaignId) qs.set('campaignId', params.campaignId);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<AnalyticsSummaryDTO>(`/api/analytics${suffix}`, {
      method: 'GET',
      cache: 'no-store',
    });
  },
};

export function getShortLinkOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return process.env.APP_URL || '';
}

export function formatShortUrl(shortPath: string): string {
  const origin = getShortLinkOrigin();
  return origin ? `${origin}${shortPath}` : shortPath;
}
