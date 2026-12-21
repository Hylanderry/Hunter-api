export interface HealthResponse {
  status: string;
  uptime?: number;
  service?: string;
  version?: string;
  total_leads?: number;
  memory_mb?: number;
}

export interface PipelineReport {
  total_leads: number;
  enriched_leads?: number;
  enrichment_success_rate: number;
  by_status?: Record<string, number>;
  by_niche?: Record<string, number>;
  by_priority?: Record<string, number>;
  by_source?: Record<string, number>;
  with_email?: number;
  with_whatsapp?: number;
  with_cnpj?: number;
  avg_lead_score?: number;
  avg_maturity_score?: number;
}

export interface ActivityEntry {
  id?: string;
  timestamp: string;
  type: string;
  action: string;
  details?: Record<string, unknown>;
}

export interface Lead {
  id: string;
  campaign_id?: string | null;
  name?: string | null;
  company: string;
  company_legal_name?: string | null;
  category?: string | null;
  niche?: string | null;
  email?: string | null;
  email_score?: number | null;
  email_deliverability?: string | null;
  email_dns_auth?: { has_spf?: boolean; has_dmarc?: boolean } | null;
  phone?: string | null;
  whatsapp?: string | null;
  whatsapp_url?: string | null;
  cnpj?: string | null;
  company_size?: string | null;
  website?: string | null;
  city?: string | null;
  uf?: string | null;
  address?: string | null;
  source?: string | null;
  rating?: number | null;
  reviews?: number | null;
  instagram_url?: string | null;
  facebook_url?: string | null;
  linkedin_url?: string | null;
  status: string;
  tech_stack?: string[];
  systems_detected?: string[];
  tracking_audit?: TrackingAudit | null;
  opportunity_tags?: string[];
  opportunities?: string[];
  pain_hypothesis?: string | null;
  digital_maturity_score?: number | null;
  lead_score?: number | null;
  outreach_priority?: string | null;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface TrackingAudit {
  gtm_ids: string[];
  ga4_ids: string[];
  google_ads_ids: string[];
  meta_pixel_ids: string[];
  uses_gtm: boolean;
  uses_server_side_gtm: boolean;
  has_cmp_consent_banner: boolean;
  has_meta_domain_verification: boolean;
  inspected_gtm?: boolean;
}

export interface WebsiteInspection {
  success: boolean;
  website?: string;
  crawl_mode?: string;
  enrichment_error?: string;
  page_title?: string;
  meta_description?: string;
  email_found?: string | null;
  phone_found?: string | null;
  whatsapp?: string | null;
  whatsapp_url?: string | null;
  cnpj?: string | null;
  tech_stack?: string[];
  tech_by_category?: Record<string, string[]>;
  systems_detected?: string[];
  tracking_audit?: TrackingAudit;
  subdomains?: string[];
  has_ssl?: boolean;
  health?: {
    has_ssl?: boolean;
    ssl_valid?: boolean;
    is_mobile_friendly?: boolean;
    has_seo_meta?: boolean;
    has_open_graph?: boolean;
    has_structured_data?: boolean;
    is_link_aggregator?: boolean;
    is_spa_shell?: boolean;
    response_time_ms?: number | null;
    html_size_kb?: number;
    server_header?: string | null;
  };
  social_links?: Record<string, string | null>;
  services_offered?: string[];
  analysis?: {
    digital_maturity_score?: number;
    lead_score?: number;
    outreach_priority?: string;
    opportunity_tags?: string[];
    opportunities?: string[];
    pain_hypothesis?: string;
  };
  cnpj_details?: CnpjDetails | null;
}

export interface CnpjDetails {
  valid: boolean;
  cnpj?: string;
  razao_social?: string | null;
  nome_fantasia?: string | null;
  situacao_cadastral?: string | null;
  porte?: string | null;
  capital_social?: number | null;
  cnae_fiscal?: string | number | null;
  cnae_descricao?: string | null;
  data_inicio_atividade?: string | null;
  municipio?: string | null;
  uf?: string | null;
  telefone_receita?: string | null;
  email_receita?: string | null;
  socios?: Array<{ nome: string; qualificacao?: string | null }>;
  provider?: string;
  error?: string;
}

export interface EmailValidationResult {
  email: string;
  valid: boolean;
  deliverability: string;
  score: number;
  reason: string;
  warning?: string;
  validation_time_ms: number;
  steps: {
    syntax?: { valid: boolean; error?: string };
    disposable?: { is_disposable: boolean };
    role_based?: { is_role_based: boolean; prefix?: string };
    mx?: { valid: boolean; primary_mx?: string; error?: string };
    dns_auth?: { has_spf: boolean; has_dmarc: boolean; configured: boolean };
    smtp?: { verified: boolean | null; smtp_response?: string | null; error?: string; message?: string; port_25_blocked?: boolean };
    catch_all?: { is_catch_all: boolean | null; tested?: boolean };
  };
}

export interface ScrapeJob {
  id: string;
  campaign_id?: string | null;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
  progress_pct?: number;
  query?: string;
  location?: string | null;
  exhaustion_state?: 'ok' | 'city_exhausted' | 'segmentation_too_strict';
  relaxation_suggestions?: Array<{ reason: string; count: number }>;
  stats?: {
    discovered?: number;
    analyzed?: number;
    created?: number;
    duplicates_filtered?: number;
    filtered_out_by_segment?: number;
  };
  config?: {
    campaignId?: string | null;
    query?: string;
    location?: string;
    niche?: string | null;
    maxResults?: number;
    sources?: string[];
  };
  progress?: {
    phase?: string;
    discovered?: number;
    processed?: number;
    total?: number;
    created?: number;
    duplicates?: number;
    filtered_out?: number;
    errors?: number;
    percent?: number;
  };
  created_at: string;
  started_at?: string | null;
  completed_at?: string | null;
  error?: string | null;
}

export interface ScrapeStatusResponse {
  is_running: boolean;
  queue: {
    active_job_id: string | null;
    queued_count: number;
    total_jobs: number;
  };
  browser_mode?: string;
}

export interface ScrapePresetsResponse {
  niches: Array<{
    id: string;
    name: string;
    keywords?: string[];
    expectedCategories?: string[];
  }>;
  system_categories?: Record<string, string[]>;
  opportunity_tags?: string[];
}

export interface ApiTokenInfo {
  id: string;
  prefix?: string;
  name: string;
  role: string;
  permissions: string[];
  active: boolean;
  created_at: string;
  token?: string;
}

export interface Campaign {
  id: string;
  name: string;
  niche: string | null;
  query: string;
  location: string;
  limit?: number;
  leads_count?: number;
  sources: string[];
  validate_emails: boolean;
  enrich_websites: boolean;
  optional_apis?: {
    places_api_key?: string;
    serper_api_key?: string;
    receitaws_token?: string;
    gmail_account?: string;
  };
  current_step: number;
  paused?: boolean;
  status_health?: 'green' | 'yellow' | 'red';
  pending_reason?: string | null;
  created_at: string;
}

export interface CronTask {
  id: string;
  campaign_id?: string | null;
  name: string;
  type: 'collect' | 'enrich_ai';
  interval_minutes: number;
  active: boolean;
  config?: {
    query?: string;
    location?: string;
    niche?: string | null;
    maxResults?: number;
    filters?: Record<string, unknown>;
  };
  last_run_at?: string | null;
  last_status?: string;
  last_summary?: string | null;
  created_at: string;
}

export interface GlobalApiSettings {
  ai_provider: 'none' | 'groq' | 'openai' | 'anthropic' | 'gemini' | 'custom';
  ai_api_key_masked?: string;
  has_ai_key?: boolean;
  ai_base_url: string;
  ai_model: string;
  api_enabled: boolean;
  mcp_enabled: boolean;
  mcp_endpoint: string;
  default_cnpj_provider: string;
  updated_at?: string | null;
}

export interface GmailConfig {
  configured: boolean;
  client_id: string;
  client_secret_masked: string;
  redirect_uri: string;
  daily_limit_per_account: number;
}

export interface GmailAccount {
  email: string;
  active: boolean;
  has_refresh_token: boolean;
  daily_sent_count: number;
  daily_limit: number;
  connected_at: string;
}

export interface OutreachQueueItem {
  id?: string;
  company: string;
  email: string;
  website?: string;
  whatsapp?: string;
  niche?: string;
  variant?: string;
  subject: string;
  body: string;
  status: 'pending' | 'sent' | 'bounced' | 'replied' | 'invalid_skipped';
  deliverability?: string;
  validation_score?: number;
  sent_by?: string;
  sent_at?: string;
  message_id?: string;
}

export interface OutreachQueueResponse {
  total: number;
  pending: number;
  sent: number;
  bounced: number;
  replied: number;
  items: OutreachQueueItem[];
  experiments: Record<string, { sent: number; replies: number; positive: number }>;
}

export interface GmailInboxMessage {
  id: string;
  account: string;
  from: string;
  subject: string;
  date: string;
  snippet: string;
}
