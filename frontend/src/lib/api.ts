/**
 * Centralized Hunter API Client & Types
 * Connects directly to the self-hosted Hunter Express API (local proxy or VPS URL)
 * No login flow required: Bearer token is configured via VITE_API_TOKEN or Settings (/app/settings).
 */

const STORAGE_URL_KEY = 'hunter_api_url'
const STORAGE_TOKEN_KEY = 'hunter_api_token'

export class ApiError extends Error {
  status: number
  payload?: unknown

  constructor(message: string, status: number, payload?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

export function getApiConfig() {
  const storedUrl = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_URL_KEY) : null
  const storedToken = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_TOKEN_KEY) : null

  const envUrl = (import.meta.env.VITE_API_URL as string | undefined) || ''
  const envToken = (import.meta.env.VITE_API_TOKEN as string | undefined) || ''

  return {
    baseUrl: (storedUrl ?? envUrl).replace(/\/+$/, ''),
    token: (storedToken ?? envToken).trim(),
  }
}

export function saveApiConfig(baseUrl: string, token: string) {
  if (typeof window === 'undefined') return
  const cleanUrl = baseUrl.trim().replace(/\/+$/, '')
  const cleanToken = token.trim()

  if (cleanUrl) localStorage.setItem(STORAGE_URL_KEY, cleanUrl)
  else localStorage.removeItem(STORAGE_URL_KEY)

  if (cleanToken) localStorage.setItem(STORAGE_TOKEN_KEY, cleanToken)
  else localStorage.removeItem(STORAGE_TOKEN_KEY)
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const { baseUrl, token } = getApiConfig()
  const url = `${baseUrl}${path}`

  const headers = new Headers(options.headers || {})
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json')
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(url, { ...options, headers })

  const contentType = res.headers.get('content-type') || ''
  const isJson = contentType.includes('application/json')
  const body = isJson ? await res.json().catch(() => null) : await res.text().catch(() => '')

  if (!res.ok) {
    const errMsg =
      (body && typeof body === 'object' && ('error' in body || 'message' in body)
        ? String((body as { error?: string; message?: string }).error || (body as { message?: string }).message)
        : null) || `Erro HTTP ${res.status}`
    throw new ApiError(errMsg, res.status, body)
  }

  return body as T
}

// === TYPES ===

export interface HealthResponse {
  status: string
  uptime: number
  leads_in_db: number
  scraper_queue?: {
    active_job_id: string | null
    queued_count: number
    total_jobs_tracked: number
  }
  response_time_ms: number
  timestamp: string
  version: string
  cache?: {
    hits: number
    misses: number
    keys: number
    hitRate: string
  }
}

export interface PipelineReport {
  total_leads: number
  leads_by_status: Record<string, number>
  leads_by_source: Record<string, number>
  leads_by_niche?: Record<string, number>
  leads_by_priority?: Record<string, number>
  top_technologies?: Record<string, number>
  top_opportunities?: Record<string, number>
  enrichment_success_rate: number
  drafts_pending: number
  messages_sent: number
  recent_activity: ActivityLogItem[]
}

export interface ActivityLogItem {
  timestamp: string
  agent: string
  action: string
  details?: Record<string, unknown>
  success?: boolean
}

export interface Lead {
  id: string
  name: string
  company: string
  company_legal_name?: string | null
  category?: string | null
  niche?: string | null
  role?: string | null
  decision_makers?: Array<{ nome: string; qualificacao: string }>
  email?: string | null
  phone?: string | null
  whatsapp?: string | null
  whatsapp_url?: string | null
  cnpj?: string | null
  company_size?: string | null
  website?: string | null
  city?: string | null
  uf?: string | null
  address?: string | null
  maps_url?: string | null
  instagram_url?: string | null
  facebook_url?: string | null
  linkedin_url?: string | null
  tiktok_url?: string | null
  youtube_url?: string | null
  twitter_url?: string | null
  source: string
  status: string
  rating?: number | null
  reviews?: number | null
  tech_stack?: string[]
  tech_by_category?: Record<string, string[]>
  systems_detected?: string[]
  subdomains?: string[]
  has_ssl?: boolean | null
  digital_maturity_score?: number | null
  lead_score?: number | null
  outreach_priority?: 'hot' | 'warm' | 'cold' | string | null
  opportunity_tags?: string[]
  opportunities?: string[]
  pain_hypothesis?: string | null
  confidence_score?: number | null
  notes?: string | null
  created_at: string
  updated_at?: string
}

export interface Enrichment {
  id: string
  lead_id: string
  website?: string | null
  email_found?: string | null
  email_validation?: Record<string, unknown> | null
  phone_found?: string | null
  whatsapp?: string | null
  whatsapp_url?: string | null
  cnpj?: string | null
  cnpj_details?: Record<string, unknown> | null
  tech_stack?: string[]
  systems_detected?: string[]
  subdomains?: string[]
  crawled_pages?: string[]
  services_offered?: string[]
  digital_maturity_score?: number | null
  lead_score?: number | null
  outreach_priority?: string | null
  opportunity_tags?: string[]
  opportunities?: string[]
  pain_hypothesis?: string | null
  enrichment_source?: string
  enriched_at: string
}

export interface LeadDetailResponse extends Lead {
  enrichments: Enrichment[]
}

export interface NichePreset {
  id: string
  name: string
  defaultSearchTerm: string
  expectedCategories: string[]
  keywordsSample: string[]
  dorkTemplates: string[]
}

export interface ScrapePresetsResponse {
  niches: NichePreset[]
  technologies: {
    total_signatures: number
    categories: Record<string, string[]>
    link_aggregators_tracked: string[]
  }
  system_footprints: string[]
  opportunity_tags: string[]
  available_sources: string[]
  available_channels: string[]
  supported_modes: string[]
}

export interface ScrapeJobSummary {
  id: string
  status: 'queued' | 'running' | 'completed' | 'failed' | 'cancelled' | 'cancelling' | 'interrupted'
  progress_pct: number
  mode: 'discover' | 'urls' | 're_enrich'
  query: string
  location?: string | null
  stats: {
    discovered: number
    analyzed: number
    matched_segment: number
    filtered_out_by_segment: number
    duplicates_filtered: number
    created: number
    updated: number
    filter_rejection_breakdown?: Record<string, number>
  }
  created_at: string
  finished_at?: string | null
}

export interface ScrapeJobDetail extends ScrapeJobSummary {
  started_at?: string | null
  error?: string
  dorks_executed?: string[]
  config: Record<string, unknown>
  leads: Lead[]
  filtered_samples?: Array<Record<string, unknown>>
}

export interface InspectWebsiteResult {
  success: boolean
  website?: string
  root_domain?: string
  crawl_mode?: string
  crawled_pages?: string[]
  page_title?: string
  meta_description?: string
  email_found?: string | null
  phone_found?: string | null
  whatsapp?: string | null
  whatsapp_url?: string | null
  cnpj?: string | null
  cnpj_details?: Record<string, unknown> | null
  tech_stack?: string[]
  tech_by_category?: Record<string, string[]>
  systems_detected?: string[]
  subdomains?: string[]
  has_ssl?: boolean
  niche?: string
  niche_name?: string
  digital_maturity_score?: number
  lead_score?: number
  outreach_priority?: string
  opportunity_tags?: string[]
  opportunities?: string[]
  pain_hypothesis?: string
  social_links?: Record<string, string>
  enrichment_error?: string
}

export interface ApiTokenItem {
  id: string
  token: string
  name: string
  role: string
  permissions: string[]
  created_at: string
  active: boolean
}

export interface LeadsFilterParams {
  status?: string
  source?: string
  city?: string
  niche?: string
  tech?: string
  missing_tech?: string
  opportunity?: string
  priority?: string
  min_score?: string | number
  min_rating?: string | number
  has_whatsapp?: string | boolean
  has_email?: string | boolean
  has_website?: string | boolean
  has_cnpj?: string | boolean
  q?: string
  limit?: number
}

function toQueryString(params: Record<string, unknown>): string {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '' && v !== 'all') {
      sp.set(k, String(v))
    }
  }
  const str = sp.toString()
  return str ? `?${str}` : ''
}

// === API ENDPOINTS ===

export const hunterApi = {
  // Health (no auth)
  getHealth: () => apiRequest<HealthResponse>('/health'),

  // Reports & Activity
  getPipelineReport: () => apiRequest<PipelineReport>('/api/reports/pipeline'),
  getActivityLogs: (limit = 100) =>
    apiRequest<{ count: number; entries: ActivityLogItem[] }>(`/api/reports/activity?limit=${limit}`),

  // Scraper Presets, Dorks, Inspector & CNPJ
  getPresets: () => apiRequest<ScrapePresetsResponse>('/api/scrape/presets'),
  previewDorks: (payload: Record<string, unknown>) =>
    apiRequest<{ count: number; dorks: string[] }>('/api/scrape/dorks/preview', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  inspectWebsite: (payload: {
    url: string
    maxPages?: number
    checkSubdomains?: boolean
    lookupCnpj?: boolean
    forceBrowser?: boolean
    niche?: string | null
    saveLead?: boolean
    company?: string | null
    city?: string | null
  }) =>
    apiRequest<InspectWebsiteResult & { status?: string; lead?: Lead }>('/api/scrape/inspect', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  lookupCnpj: (cnpj: string) =>
    apiRequest<Record<string, unknown>>(`/api/scrape/cnpj/${encodeURIComponent(cnpj)}`),

  // Scraper Concurrent Jobs
  createScrapeJob: (payload: Record<string, unknown>) =>
    apiRequest<{ message: string; job_id: string; status: string; mode: string }>(
      '/api/scrape/jobs',
      { method: 'POST', body: JSON.stringify(payload) }
    ),
  getScrapeJobs: (limit = 30) =>
    apiRequest<{ queue: HealthResponse['scraper_queue']; jobs: ScrapeJobSummary[] }>(
      `/api/scrape/jobs?limit=${limit}`
    ),
  getScrapeJob: (id: string) => apiRequest<ScrapeJobDetail>(`/api/scrape/jobs/${id}`),
  cancelScrapeJob: (id: string) =>
    apiRequest<{ message: string; job_id: string; status: string }>(
      `/api/scrape/jobs/${id}/cancel`,
      { method: 'POST' }
    ),

  // Leads CRUD & Segmented Filtering
  getLeads: (filters: LeadsFilterParams = {}) =>
    apiRequest<{ count: number; leads: Lead[] }>(
      `/api/leads${toQueryString(filters as Record<string, unknown>)}`
    ),
  getLeadById: (id: string) => apiRequest<LeadDetailResponse>(`/api/leads/${id}`),
  createLead: (payload: Partial<Lead>) =>
    apiRequest<Lead & { _duplicate?: boolean; message?: string; lead?: Lead }>('/api/leads', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateLead: (id: string, patch: Partial<Lead>) =>
    apiRequest<Lead>(`/api/leads/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteLead: (id: string) =>
    apiRequest<{ message: string }>(`/api/leads/${id}`, { method: 'DELETE' }),

  // Email Validation
  validateEmail: (email: string) =>
    apiRequest<Record<string, unknown>>('/api/validate-email', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  // Export (Blob download with Bearer Auth)
  downloadExport: async (
    format: 'csv' | 'xlsx' | 'json' | 'sql',
    template = 'segmented',
    filters: LeadsFilterParams = {}
  ) => {
    const { baseUrl, token } = getApiConfig()
    const qs = toQueryString({ template, ...(filters as Record<string, unknown>) })
    const res = await fetch(`${baseUrl}/api/export/${format}${qs}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!res.ok) {
      throw new ApiError(`Falha na exportação (${res.status})`, res.status)
    }
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `hunter-leads-${template}-${new Date().toISOString().slice(0, 10)}.${format}`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  },

  // Tokens & Maintenance
  getTokens: () => apiRequest<{ tokens: ApiTokenItem[] }>('/api/tokens'),
  createToken: (name: string, role: 'admin' | 'agent' | 'viewer' = 'agent') =>
    apiRequest<ApiTokenItem>('/api/tokens', {
      method: 'POST',
      body: JSON.stringify({ name, role }),
    }),
  deactivateToken: (id: string) =>
    apiRequest<{ message: string }>(`/api/tokens/${id}`, { method: 'DELETE' }),
  clearCache: () => apiRequest<{ message: string }>('/api/cache/clear', { method: 'POST' }),
  cleanupBrowser: () => apiRequest<{ message: string }>('/api/scrape/cleanup', { method: 'POST' }),
}

// === QUERY KEYS ===
export const queryKeys = {
  health: ['health'] as const,
  pipeline: ['pipeline'] as const,
  activity: (limit: number) => ['activity', limit] as const,
  presets: ['scrape-presets'] as const,
  jobs: ['scrape-jobs'] as const,
  job: (id: string) => ['scrape-job', id] as const,
  leads: (filters: LeadsFilterParams) => ['leads', filters] as const,
  lead: (id: string) => ['lead', id] as const,
  tokens: ['tokens'] as const,
}
