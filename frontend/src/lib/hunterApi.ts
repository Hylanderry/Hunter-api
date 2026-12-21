import type {
  ActivityEntry,
  ApiTokenInfo,
  Campaign,
  CnpjDetails,
  CronTask,
  EmailValidationResult,
  GlobalApiSettings,
  GmailAccount,
  GmailConfig,
  GmailInboxMessage,
  HealthResponse,
  Lead,
  OutreachQueueResponse,
  PipelineReport,
  ScrapeJob,
  ScrapePresetsResponse,
  ScrapeStatusResponse,
  WebsiteInspection,
} from '@/types/hunter';

const STORAGE_URL_KEY = 'hunter_api_url';
const STORAGE_TOKEN_KEY = 'hunter_api_token';

export class HunterApiError extends Error {
  status: number;
  payload?: unknown;

  constructor(message: string, status: number, payload?: unknown) {
    super(message);
    this.name = 'HunterApiError';
    this.status = status;
    this.payload = payload;
  }
}

export function getApiConfig() {
  const storedUrl = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_URL_KEY) : null;
  const storedToken = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_TOKEN_KEY) : null;
  const envUrl = (import.meta.env.VITE_API_URL as string | undefined) || '';
  const envToken = (import.meta.env.VITE_API_TOKEN as string | undefined) || '';

  return {
    baseUrl: (storedUrl ?? envUrl).replace(/\/+$/, ''),
    token: (storedToken ?? envToken).trim(),
  };
}

export function saveApiConfig(baseUrl: string, token: string) {
  if (typeof window === 'undefined') return;
  const cleanUrl = baseUrl.trim().replace(/\/+$/, '');
  const cleanToken = token.trim();

  if (cleanUrl) window.localStorage.setItem(STORAGE_URL_KEY, cleanUrl);
  else window.localStorage.removeItem(STORAGE_URL_KEY);

  if (cleanToken) window.localStorage.setItem(STORAGE_TOKEN_KEY, cleanToken);
  else window.localStorage.removeItem(STORAGE_TOKEN_KEY);
}

let sessionBootstrapPromise: Promise<string | null> | null = null;

/**
 * Em modo Self-Hosted local (127.0.0.1 / localhost), busca automaticamente o token local
 * no endpoint /local-session para que o painel funcione sem login manual.
 */
async function ensureLocalToken(): Promise<string | null> {
  const { baseUrl, token } = getApiConfig();
  if (token) return token;
  if (typeof window === 'undefined') return null;

  const isLocalHost = ['127.0.0.1', 'localhost'].includes(window.location.hostname);
  if (!isLocalHost && baseUrl) return null;

  if (!sessionBootstrapPromise) {
    sessionBootstrapPromise = fetch(`${baseUrl}/api/local-session`)
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json()) as { token?: string };
        if (data?.token) {
          saveApiConfig(baseUrl, data.token);
          return data.token;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        sessionBootstrapPromise = null;
      });
  }

  return sessionBootstrapPromise;
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const { baseUrl } = getApiConfig();
  let { token } = getApiConfig();
  if (!token && !path.startsWith('/health')) {
    token = (await ensureLocalToken()) || '';
  }

  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${baseUrl}${path}`, { ...options, headers });
  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  if (!res.ok) {
    const msg =
      typeof parsed === 'object' && parsed !== null && 'error' in parsed
        ? String((parsed as { error: unknown }).error)
        : `Erro HTTP ${res.status}`;
    throw new HunterApiError(msg, res.status, parsed);
  }

  return parsed as T;
}

export const hunterApi = {
  health: () => apiRequest<HealthResponse>('/health'),

  getPipelineReport: (campaignId?: string | null) =>
    apiRequest<PipelineReport>(
      campaignId ? `/api/reports/pipeline?campaign_id=${encodeURIComponent(campaignId)}` : '/api/reports/pipeline',
    ),

  getActivity: (limit = 40) =>
    apiRequest<{ count?: number; entries?: ActivityEntry[]; activity?: ActivityEntry[]; logs?: ActivityEntry[] }>(
      `/api/reports/activity?limit=${limit}`,
    ),

  getStatus: () => apiRequest<ScrapeStatusResponse>('/api/scrape/status'),

  getPresets: () => apiRequest<ScrapePresetsResponse>('/api/scrape/presets'),

  getLeads: (params: Record<string, string | number | boolean | undefined> = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<{ total: number; count?: number; leads: Lead[] }>(`/api/leads${suffix}`);
  },

  updateLead: (id: string, patch: Partial<Lead>) =>
    apiRequest<{ lead: Lead }>(`/api/leads/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  deleteLead: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/api/leads/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getJobs: (campaignId?: string | null) =>
    apiRequest<{ jobs: ScrapeJob[] }>(
      campaignId ? `/api/scrape/jobs?campaign_id=${encodeURIComponent(campaignId)}` : '/api/scrape/jobs',
    ),

  getJob: (id: string) => apiRequest<{ job: ScrapeJob; leads?: Lead[] }>(`/api/scrape/jobs/${encodeURIComponent(id)}`),

  createJob: (payload: {
    campaignId?: string | null;
    query: string;
    location?: string;
    niche?: string | null;
    maxResults?: number;
    sources?: string[];
    enrichWebsites?: boolean;
    validateEmails?: boolean;
    filters?: Record<string, unknown>;
  }) =>
    apiRequest<{ job: ScrapeJob }>('/api/scrape/jobs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  cancelJob: (id: string) =>
    apiRequest<{ cancelled: boolean }>(`/api/scrape/jobs/${encodeURIComponent(id)}/cancel`, {
      method: 'POST',
    }),

  inspectWebsite: (payload: {
    url: string;
    maxPages?: number;
    checkSubdomains?: boolean;
    lookupCnpj?: boolean;
    forceBrowser?: boolean;
    saveLead?: boolean;
    niche?: string | null;
  }) =>
    apiRequest<WebsiteInspection>('/api/scrape/inspect', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  previewDorks: (payload: { niche?: string; city?: string; system?: string; keywords?: string[] }) =>
    apiRequest<{ dorks: string[] }>('/api/scrape/dorks/preview', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  lookupCnpj: (cnpj: string) =>
    apiRequest<CnpjDetails>(`/api/scrape/cnpj/${encodeURIComponent(cnpj.replace(/\D/g, ''))}`),

  validateEmail: (payload: { email: string; checkSmtp?: boolean; checkCatchAll?: boolean; checkAuthDns?: boolean; strict?: boolean }) =>
    apiRequest<EmailValidationResult>('/api/validate-email', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  validateEmailsBatch: (payload: { emails: string[]; checkSmtp?: boolean; checkCatchAll?: boolean; checkAuthDns?: boolean; strict?: boolean }) =>
    apiRequest<{ total: number; valid: number; invalid: number; results: EmailValidationResult[] }>('/api/validate-emails', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Campaigns
  getCampaigns: () => apiRequest<{ campaigns: Campaign[] }>('/api/campaigns'),

  createCampaign: (payload: {
    name: string;
    niche?: string | null;
    query?: string;
    location?: string;
    limit?: number;
    sources?: string[];
    validate_emails?: boolean;
    enrich_websites?: boolean;
    optional_apis?: Record<string, string>;
  }) =>
    apiRequest<{ campaign: Campaign }>('/api/campaigns', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateCampaign: (id: string, patch: Partial<Campaign>) =>
    apiRequest<{ campaign: Campaign }>(`/api/campaigns/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  deleteCampaign: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/api/campaigns/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Gmail OAuth2 & Outreach Queue
  getGmailConfig: () => apiRequest<GmailConfig>('/api/gmail/config'),

  saveGmailConfig: (payload: { client_id: string; client_secret?: string; redirect_uri?: string; daily_limit_per_account?: number }) =>
    apiRequest<GmailConfig>('/api/gmail/config', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getGmailOAuthUrl: () => apiRequest<{ url: string }>('/api/gmail/oauth/url'),

  getGmailAccounts: () => apiRequest<{ accounts: GmailAccount[] }>('/api/gmail/accounts'),

  removeGmailAccount: (email: string) =>
    apiRequest<{ removed: boolean }>(`/api/gmail/accounts/${encodeURIComponent(email)}`, {
      method: 'DELETE',
    }),

  getOutreachQueue: () => apiRequest<OutreachQueueResponse>('/api/gmail/queue'),

  sendGmailBatch: (count = 1) =>
    apiRequest<{ sent_count: number; results: Array<{ ok: boolean; email: string; sent_by?: string; error?: string }> }>(
      '/api/gmail/send-batch',
      {
        method: 'POST',
        body: JSON.stringify({ count }),
      },
    ),

  getGmailInbox: () => apiRequest<{ messages: GmailInboxMessage[] }>('/api/gmail/inbox'),

  getTokens: () => apiRequest<{ tokens: ApiTokenInfo[] }>('/api/tokens'),

  createToken: (payload: { name: string; role: string; permissions: string[] }) =>
    apiRequest<{ token: ApiTokenInfo & { token: string } }>('/api/tokens', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getCacheStats: () => apiRequest<Record<string, unknown>>('/api/cache/stats'),

  clearCache: () => apiRequest<{ cleared: boolean }>('/api/cache/clear', { method: 'POST' }),

  // Crons & Global Settings
  getCrons: (campaignId?: string | null) =>
    apiRequest<{ crons: CronTask[] }>(
      campaignId ? `/api/crons?campaign_id=${encodeURIComponent(campaignId)}` : '/api/crons',
    ),

  createCron: (payload: {
    campaign_id?: string | null;
    name: string;
    type: 'collect' | 'enrich_ai';
    interval_minutes: number;
    query?: string;
    location?: string;
    niche?: string | null;
    maxResults?: number;
    filters?: Record<string, unknown>;
  }) =>
    apiRequest<{ cron: CronTask }>('/api/crons', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateCron: (id: string, patch: Partial<CronTask>) =>
    apiRequest<{ cron: CronTask }>(`/api/crons/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  runCronNow: (id: string) =>
    apiRequest<{ cron: CronTask }>(`/api/crons/${encodeURIComponent(id)}/run`, {
      method: 'POST',
    }),

  deleteCron: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/api/crons/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getGlobalSettings: () => apiRequest<GlobalApiSettings>('/api/settings/global'),

  saveGlobalSettings: (payload: {
    ai_provider?: string;
    ai_api_key?: string;
    ai_base_url?: string;
    ai_model?: string;
    api_enabled?: boolean;
    mcp_enabled?: boolean;
  }) =>
    apiRequest<GlobalApiSettings>('/api/settings/global', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  testAiConnection: (payload?: {
    ai_provider?: string;
    ai_api_key?: string;
    ai_base_url?: string;
    ai_model?: string;
    prompt?: string;
  }) =>
    apiRequest<{ ok: boolean; provider?: string; model?: string; text?: string; error?: string; latency_ms?: number }>(
      '/api/settings/test-ai',
      {
        method: 'POST',
        body: JSON.stringify(payload || {}),
      },
    ),

  downloadExport: async (
    format: 'csv' | 'xlsx' | 'json',
    params: Record<string, string | number | boolean | undefined> = {},
  ) => {
    const { baseUrl } = getApiConfig();
    const token = getApiConfig().token || (await ensureLocalToken()) || '';
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const res = await fetch(`${baseUrl}/api/export/${format}${suffix}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new HunterApiError(`Falha ao exportar (${res.status})`, res.status);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hunter-leads.${format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
