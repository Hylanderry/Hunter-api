/**
 * Serviço de armazenamento JSON para Lead Prospector API
 * Armazena dados em arquivos JSON na pasta data/ com suporte a filtros segmentados avançados
 */
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DATA_DIR = path.join(__dirname, '../../data');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const FILES = {
  leads: path.join(DATA_DIR, 'leads.json'),
  enrichments: path.join(DATA_DIR, 'enrichments.json'),
  outreach: path.join(DATA_DIR, 'outreach_drafts.json'),
  activity: path.join(DATA_DIR, 'activity_log.json')
};

function loadJSON(filepath) {
  try {
    if (!fs.existsSync(filepath)) return [];
    const data = fs.readFileSync(filepath, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error(`Erro ao ler ${filepath}:`, err.message);
    return [];
  }
}

// Lazy reference to cache to prevent stale reads after scraper/lead mutations
function invalidateApiCache() {
  try {
    const { cache } = require('../middleware/cache');
    cache.clear();
  } catch (_) {}
}

function saveJSON(filepath, data) {
  try {
    const jsonStr = JSON.stringify(data, null, 2);
    fs.writeFileSync(filepath, jsonStr, { encoding: 'utf8' });
    if (filepath === FILES.leads || filepath === FILES.enrichments || filepath === FILES.activity) {
      invalidateApiCache();
    }
  } catch (err) {
    console.error(`Erro ao salvar ${filepath}:`, err.message);
    throw err;
  }
}

function generateId() {
  return uuidv4().slice(0, 8);
}

function parseBoolFilter(val) {
  if (val === true || val === 'true' || val === '1') return true;
  if (val === false || val === 'false' || val === '0') return false;
  return null;
}

function parseCsvList(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.map(v => String(v).trim().toLowerCase()).filter(Boolean);
  return String(val).split(',').map(v => v.trim().toLowerCase()).filter(Boolean);
}

// --- Leads (com filtragem segmentada avançada) ---
function getAllLeads(filters = {}) {
  let leads = loadJSON(FILES.leads);

  if (filters.campaign_id) {
    leads = leads.filter(l => l.campaign_id === filters.campaign_id);
  }
  if (filters.status) {
    leads = leads.filter(l => l.status === filters.status);
  }
  if (filters.source) {
    leads = leads.filter(l => l.source === filters.source);
  }
  if (filters.city) {
    leads = leads.filter(l => l.city && l.city.toLowerCase().includes(String(filters.city).toLowerCase()));
  }
  if (filters.niche) {
    const targetNiche = String(filters.niche).toLowerCase();
    leads = leads.filter(l => (l.niche || '').toLowerCase().includes(targetNiche) || (l.category || '').toLowerCase().includes(targetNiche));
  }
  if (filters.priority) {
    const prio = String(filters.priority).toLowerCase();
    leads = leads.filter(l => (l.outreach_priority || '').toLowerCase() === prio);
  }
  if (filters.min_score !== undefined && filters.min_score !== '') {
    const minScore = Number(filters.min_score);
    if (!isNaN(minScore)) leads = leads.filter(l => Number(l.lead_score || 0) >= minScore);
  }
  if (filters.min_rating !== undefined && filters.min_rating !== '') {
    const minRating = Number(filters.min_rating);
    if (!isNaN(minRating)) leads = leads.filter(l => l.rating !== null && l.rating !== undefined && Number(l.rating) >= minRating);
  }
  if (filters.max_rating !== undefined && filters.max_rating !== '') {
    const maxRating = Number(filters.max_rating);
    if (!isNaN(maxRating)) leads = leads.filter(l => l.rating === null || l.rating === undefined || Number(l.rating) <= maxRating);
  }
  if (filters.min_reviews !== undefined && filters.min_reviews !== '') {
    const minRev = Number(filters.min_reviews);
    if (!isNaN(minRev)) leads = leads.filter(l => Number(l.reviews || 0) >= minRev);
  }
  if (filters.max_reviews !== undefined && filters.max_reviews !== '') {
    const maxRev = Number(filters.max_reviews);
    if (!isNaN(maxRev)) leads = leads.filter(l => Number(l.reviews || 0) <= maxRev);
  }

  // Tech / System presence filter
  const reqTech = parseCsvList(filters.tech);
  if (reqTech.length > 0) {
    leads = leads.filter(l => {
      const stack = [...(l.tech_stack || []), ...(l.systems_detected || [])].map(t => t.toLowerCase());
      return reqTech.some(rt => stack.some(s => s.includes(rt)));
    });
  }

  // Tech / System absence filter
  const missTech = parseCsvList(filters.missing_tech);
  if (missTech.length > 0) {
    leads = leads.filter(l => {
      const stack = [...(l.tech_stack || []), ...(l.systems_detected || [])].map(t => t.toLowerCase());
      return !missTech.some(mt => stack.some(s => s.includes(mt)));
    });
  }

  // Opportunity tags filter
  const oppTags = parseCsvList(filters.opportunity);
  if (oppTags.length > 0) {
    leads = leads.filter(l => {
      const tags = (l.opportunity_tags || []).map(t => t.toLowerCase());
      return oppTags.some(ot => tags.includes(ot));
    });
  }

  // Contact / Asset boolean filters
  const wantWhatsapp = parseBoolFilter(filters.has_whatsapp);
  if (wantWhatsapp !== null) {
    leads = leads.filter(l => Boolean(l.whatsapp) === wantWhatsapp);
  }
  const wantPhone = parseBoolFilter(filters.has_phone);
  if (wantPhone !== null) {
    leads = leads.filter(l => Boolean(l.phone || l.whatsapp) === wantPhone);
  }
  const wantSocial = parseBoolFilter(filters.has_social);
  if (wantSocial !== null) {
    leads = leads.filter(l => {
      const hasSoc = Boolean(
        l.instagram_url || l.facebook_url || l.linkedin_url || l.tiktok_url || l.youtube_url ||
        (l.social_links && Object.values(l.social_links).some(Boolean))
      );
      return hasSoc === wantSocial;
    });
  }
  if (filters.social_platform) {
    const sp = String(filters.social_platform).toLowerCase();
    leads = leads.filter(l => {
      const urls = [
        l.instagram_url, l.facebook_url, l.linkedin_url, l.tiktok_url, l.youtube_url,
        ...(l.social_links ? Object.values(l.social_links) : [])
      ].filter(Boolean).map(u => String(u).toLowerCase());
      return urls.some(u => u.includes(sp));
    });
  }

  const wantEmail = parseBoolFilter(filters.has_email);
  if (wantEmail !== null) {
    leads = leads.filter(l => Boolean(l.email) === wantEmail);
  }

  const wantWebsite = parseBoolFilter(filters.has_website);
  if (wantWebsite !== null) {
    leads = leads.filter(l => Boolean(l.website) === wantWebsite);
  }

  const wantCnpj = parseBoolFilter(filters.has_cnpj);
  if (wantCnpj !== null) {
    leads = leads.filter(l => Boolean(l.cnpj) === wantCnpj);
  }

  // Free-text query search
  if (filters.q) {
    const q = String(filters.q).toLowerCase().trim();
    leads = leads.filter(l => {
      const corpus = [
        l.company, l.company_legal_name, l.name, l.email, l.phone, l.whatsapp,
        l.cnpj, l.website, l.city, l.category, l.niche, l.notes
      ].filter(Boolean).join(' ').toLowerCase();
      return corpus.includes(q);
    });
  }

  return leads;
}

function getLeadById(id) {
  const leads = loadJSON(FILES.leads);
  return leads.find(l => l.id === id) || null;
}

function canonicalWebsite(raw) {
  if (!raw) return '';
  return String(raw)
    .toLowerCase()
    .trim()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split(/[?#]/)[0]
    .replace(/\/+$/, '');
}

function canonicalCompany(raw) {
  if (!raw) return '';
  return String(raw)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\b(ltda|me|epp|eireli|s\/a|sa|inc|llc)\b/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function canonicalCity(raw) {
  if (!raw) return '';
  return String(raw)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function addLead(leadData) {
  const leads = loadJSON(FILES.leads);

  // Dedup multi-chave canônico: email, cnpj, phone/whatsapp, company+city, website
  const newEmail = (leadData.email || '').toLowerCase().trim();
  const newCnpj = String(leadData.cnpj || '').replace(/\D/g, '');
  const newPhone = (leadData.phone || leadData.whatsapp || '').replace(/\D/g, '');
  const newCompany = canonicalCompany(leadData.company);
  const newCity = canonicalCity(leadData.city);
  const newWebsite = canonicalWebsite(leadData.website);

  const existing = leads.find(l => {
    if (newEmail && l.email && l.email.toLowerCase().trim() === newEmail) return true;
    if (newCnpj.length === 14 && l.cnpj && String(l.cnpj).replace(/\D/g, '') === newCnpj) return true;
    if (newPhone.length >= 10) {
      const existingPhone = (l.phone || l.whatsapp || '').replace(/\D/g, '');
      if (existingPhone.length >= 10 && existingPhone.slice(-10) === newPhone.slice(-10)) return true;
    }
    if (newCompany && newCity &&
        canonicalCompany(l.company) === newCompany &&
        canonicalCity(l.city) === newCity) return true;
    if (newWebsite && l.website && canonicalWebsite(l.website) === newWebsite) return true;
    return false;
  });

  if (existing) {
    return { ...existing, _duplicate: true };
  }

  const newLead = {
    id: leadData.id || generateId(),
    campaign_id: leadData.campaign_id || null,
    name: leadData.name || '',
    company: leadData.company || '',
    company_legal_name: leadData.company_legal_name || null,
    category: leadData.category || null,
    niche: leadData.niche || null,
    role: leadData.role || null,
    decision_makers: leadData.decision_makers || [],
    email: leadData.email || leadData.email_found || null,
    email_deliverability: leadData.email_deliverability || null,
    email_score: leadData.email_score ?? null,
    email_dns_auth: leadData.email_dns_auth || null,
    phone: leadData.phone || leadData.phone_found || null,
    whatsapp: leadData.whatsapp || null,
    whatsapp_url: leadData.whatsapp_url || null,
    cnpj: leadData.cnpj || null,
    company_size: leadData.company_size || null,
    website: leadData.website || null,
    city: leadData.city || null,
    uf: leadData.uf || null,
    address: leadData.address || null,
    maps_url: leadData.maps_url || null,
    instagram_url: leadData.instagram_url || null,
    facebook_url: leadData.facebook_url || null,
    linkedin_url: leadData.linkedin_url || null,
    tiktok_url: leadData.tiktok_url || null,
    youtube_url: leadData.youtube_url || null,
    twitter_url: leadData.twitter_url || null,
    threads_url: leadData.threads_url || null,
    pinterest_url: leadData.pinterest_url || null,
    social_links: leadData.social_links || {},
    social_platforms: Array.isArray(leadData.social_platforms) ? leadData.social_platforms : [],
    tracking_audit: leadData.tracking_audit || null,
    source: leadData.source || 'manual',
    status: leadData.status || 'new',
    rating: leadData.rating ?? null,
    reviews: leadData.reviews ?? null,
    tech_stack: Array.isArray(leadData.tech_stack) ? leadData.tech_stack : [],
    tech_by_category: leadData.tech_by_category || {},
    systems_detected: Array.isArray(leadData.systems_detected) ? leadData.systems_detected : [],
    subdomains: Array.isArray(leadData.subdomains) ? leadData.subdomains : [],
    has_ssl: leadData.has_ssl ?? null,
    digital_maturity_score: leadData.digital_maturity_score ?? null,
    lead_score: leadData.lead_score ?? null,
    outreach_priority: leadData.outreach_priority || null,
    opportunity_tags: Array.isArray(leadData.opportunity_tags) ? leadData.opportunity_tags : [],
    opportunities: Array.isArray(leadData.opportunities) ? leadData.opportunities : [],
    pain_hypothesis: leadData.pain_hypothesis || null,
    is_partner_agency: leadData.is_partner_agency || false,
    confidence_score: leadData.confidence_score || null,
    dedup_key: `${(leadData.company || '').toLowerCase()}_${(leadData.city || '').toLowerCase()}`,
    notes: leadData.notes || null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  leads.push(newLead);
  saveJSON(FILES.leads, leads);

  logActivity('api', 'lead_created', { lead_id: newLead.id, company: newLead.company });

  return newLead;
}

function updateLead(id, updates) {
  const leads = loadJSON(FILES.leads);
  const index = leads.findIndex(l => l.id === id);

  if (index === -1) return null;

  leads[index] = {
    ...leads[index],
    ...updates,
    updated_at: new Date().toISOString()
  };

  saveJSON(FILES.leads, leads);
  return leads[index];
}

function deleteLead(id) {
  const leads = loadJSON(FILES.leads);
  const filtered = leads.filter(l => l.id !== id);

  if (filtered.length === leads.length) return false;

  saveJSON(FILES.leads, filtered);
  logActivity('api', 'lead_deleted', { lead_id: id });
  return true;
}

// --- Enrichments ---
function getEnrichments(leadId = null) {
  const enrichments = loadJSON(FILES.enrichments);
  if (leadId) {
    return enrichments.filter(e => e.lead_id === leadId);
  }
  return enrichments;
}

function addEnrichment(enrichmentData) {
  const enrichments = loadJSON(FILES.enrichments);

  const enrichment = {
    id: enrichmentData.id || generateId(),
    lead_id: enrichmentData.lead_id,
    website: enrichmentData.website || null,
    email_found: enrichmentData.email_found || null,
    email_validation: enrichmentData.email_validation || null,
    phone_found: enrichmentData.phone_found || null,
    whatsapp: enrichmentData.whatsapp || null,
    whatsapp_url: enrichmentData.whatsapp_url || null,
    cnpj: enrichmentData.cnpj || null,
    cnpj_details: enrichmentData.cnpj_details || null,
    contacts: enrichmentData.contacts || null,
    instagram_url: enrichmentData.instagram_url || null,
    facebook_url: enrichmentData.facebook_url || null,
    linkedin_url: enrichmentData.linkedin_url || null,
    twitter_url: enrichmentData.twitter_url || null,
    youtube_url: enrichmentData.youtube_url || null,
    tiktok_url: enrichmentData.tiktok_url || null,
    yelp_url: enrichmentData.yelp_url || null,
    google_rating: enrichmentData.google_rating ?? null,
    google_reviews_count: enrichmentData.google_reviews_count ?? null,
    company_size: enrichmentData.company_size || null,
    industry: enrichmentData.industry || enrichmentData.niche_name || null,
    niche: enrichmentData.niche || null,
    services_offered: Array.isArray(enrichmentData.services_offered) ? enrichmentData.services_offered : [],
    tech_stack: Array.isArray(enrichmentData.tech_stack) ? enrichmentData.tech_stack : [],
    tech_by_category: enrichmentData.tech_by_category || {},
    systems_detected: Array.isArray(enrichmentData.systems_detected) ? enrichmentData.systems_detected : [],
    tracking_audit: enrichmentData.tracking_audit || null,
    email_deliverability: enrichmentData.email_deliverability || null,
    email_dns_auth: enrichmentData.email_dns_auth || null,
    subdomains: Array.isArray(enrichmentData.subdomains) ? enrichmentData.subdomains : [],
    has_ssl: enrichmentData.has_ssl ?? null,
    health: enrichmentData.health || null,
    crawled_pages: enrichmentData.crawled_pages || [],
    digital_maturity_score: enrichmentData.digital_maturity_score ?? null,
    lead_score: enrichmentData.lead_score ?? null,
    outreach_priority: enrichmentData.outreach_priority || null,
    opportunity_tags: Array.isArray(enrichmentData.opportunity_tags) ? enrichmentData.opportunity_tags : [],
    opportunities: Array.isArray(enrichmentData.opportunities) ? enrichmentData.opportunities : [],
    ig_metrics: enrichmentData.ig_metrics || null,
    pain_hypothesis: enrichmentData.pain_hypothesis || null,
    competitors: enrichmentData.competitors || [],
    website_analysis: enrichmentData.website_analysis || null,
    analysis: enrichmentData.analysis || {
      digital_maturity_score: enrichmentData.digital_maturity_score ?? null,
      lead_score: enrichmentData.lead_score ?? null,
      outreach_priority: enrichmentData.outreach_priority || null,
      opportunities: enrichmentData.opportunities || []
    },
    enrichment_source: enrichmentData.enrichment_source || 'manual',
    confidence_score: enrichmentData.confidence_score || null,
    success: enrichmentData.success !== false,
    error_message: enrichmentData.error_message || null,
    enriched_at: new Date().toISOString()
  };

  enrichments.push(enrichment);
  saveJSON(FILES.enrichments, enrichments);

  if (enrichment.success && enrichment.lead_id) {
    const leadPatch = { status: 'enriched' };
    if (enrichment.tech_stack.length > 0) leadPatch.tech_stack = enrichment.tech_stack;
    if (enrichment.systems_detected.length > 0) leadPatch.systems_detected = enrichment.systems_detected;
    if (enrichment.tracking_audit) leadPatch.tracking_audit = enrichment.tracking_audit;
    if (enrichment.email_deliverability) leadPatch.email_deliverability = enrichment.email_deliverability;
    if (enrichment.email_dns_auth) leadPatch.email_dns_auth = enrichment.email_dns_auth;
    if (enrichment.opportunity_tags.length > 0) leadPatch.opportunity_tags = enrichment.opportunity_tags;
    if (enrichment.digital_maturity_score !== null) leadPatch.digital_maturity_score = enrichment.digital_maturity_score;
    if (enrichment.lead_score !== null) leadPatch.lead_score = enrichment.lead_score;
    if (enrichment.outreach_priority) leadPatch.outreach_priority = enrichment.outreach_priority;
    if (enrichment.whatsapp) leadPatch.whatsapp = enrichment.whatsapp;
    if (enrichment.whatsapp_url) leadPatch.whatsapp_url = enrichment.whatsapp_url;
    if (enrichment.cnpj) leadPatch.cnpj = enrichment.cnpj;
    if (enrichment.niche) leadPatch.niche = enrichment.niche;
    updateLead(enrichment.lead_id, leadPatch);
  }

  logActivity('enrichment', 'enrichment_added', {
    lead_id: enrichment.lead_id,
    success: enrichment.success
  });

  return enrichment;
}

// --- Outreach Drafts ---
function getDrafts(status = null) {
  const drafts = loadJSON(FILES.outreach);
  if (status) {
    return drafts.filter(d => d.status === status);
  }
  return drafts;
}

function addDraft(draftData) {
  const drafts = loadJSON(FILES.outreach);

  const draft = {
    id: draftData.id || generateId(),
    lead_id: draftData.lead_id,
    message_text: draftData.message_text || '',
    voice_note_url: draftData.voice_note_url || null,
    channel: draftData.channel || 'instagram_dm',
    status: draftData.status || 'draft',
    created_at: new Date().toISOString(),
    sent_at: null
  };

  drafts.push(draft);
  saveJSON(FILES.outreach, drafts);

  updateLead(draft.lead_id, { status: 'drafted' });

  logActivity('outreach', 'draft_created', { draft_id: draft.id, lead_id: draft.lead_id });

  return draft;
}

function updateDraftStatus(id, status) {
  const drafts = loadJSON(FILES.outreach);
  const index = drafts.findIndex(d => d.id === id);

  if (index === -1) return null;

  drafts[index].status = status;
  if (status === 'sent') {
    drafts[index].sent_at = new Date().toISOString();
    updateLead(drafts[index].lead_id, { status: 'sent' });
  }

  saveJSON(FILES.outreach, drafts);
  return drafts[index];
}

// --- Activity Log ---
function logActivity(agent, action, details = {}, success = true) {
  const logs = loadJSON(FILES.activity);

  const entry = {
    timestamp: new Date().toISOString(),
    agent,
    action,
    details,
    success
  };

  logs.push(entry);

  if (logs.length > 1000) {
    logs.splice(0, logs.length - 1000);
  }

  saveJSON(FILES.activity, logs);
  return entry;
}

function getActivityLog(limit = 50) {
  const logs = loadJSON(FILES.activity);
  return logs.slice(-limit);
}

// --- Reports ---
function getPipelineReport(campaignId = null) {
  let leads = loadJSON(FILES.leads);
  if (campaignId) {
    leads = leads.filter(l => l.campaign_id === campaignId);
  }
  const enrichments = loadJSON(FILES.enrichments);
  const drafts = loadJSON(FILES.outreach);
  const activity = loadJSON(FILES.activity);

  const byStatus = {};
  const bySource = {};
  const byNiche = {};
  const byPriority = {};
  const techCounts = {};
  const oppCounts = {};

  const byDeliverability = {};
  let withEmail = 0;
  let withWhatsapp = 0;
  let withCnpj = 0;
  let leadScoreSum = 0;
  let leadScoreCount = 0;
  let maturitySum = 0;
  let maturityCount = 0;

  leads.forEach(lead => {
    byStatus[lead.status] = (byStatus[lead.status] || 0) + 1;
    bySource[lead.source] = (bySource[lead.source] || 0) + 1;
    if (lead.niche) byNiche[lead.niche] = (byNiche[lead.niche] || 0) + 1;
    if (lead.outreach_priority) byPriority[lead.outreach_priority] = (byPriority[lead.outreach_priority] || 0) + 1;
    if (lead.email) withEmail++;
    if (lead.whatsapp) withWhatsapp++;
    if (lead.cnpj) withCnpj++;
    if (lead.email_deliverability) {
      byDeliverability[lead.email_deliverability] = (byDeliverability[lead.email_deliverability] || 0) + 1;
    }
    if (typeof lead.lead_score === 'number') {
      leadScoreSum += lead.lead_score;
      leadScoreCount++;
    }
    if (typeof lead.digital_maturity_score === 'number') {
      maturitySum += lead.digital_maturity_score;
      maturityCount++;
    }

    for (const t of lead.tech_stack || []) {
      techCounts[t] = (techCounts[t] || 0) + 1;
    }
    for (const tag of lead.opportunity_tags || []) {
      oppCounts[tag] = (oppCounts[tag] || 0) + 1;
    }
  });

  const successfulEnrichments = enrichments.filter(e => e.success).length;
  const enrichmentRate = enrichments.length > 0
    ? Math.round((successfulEnrichments / enrichments.length) * 10000) / 100
    : 0;

  const pendingDrafts = drafts.filter(d => d.status === 'draft').length;
  const sentMessages = drafts.filter(d => d.status === 'sent').length;

  const lastRuns = {};
  for (let i = activity.length - 1; i >= 0; i--) {
    const agent = activity[i].agent;
    if (!lastRuns[agent]) {
      lastRuns[agent] = activity[i].timestamp;
    }
  }

  const topTechnologies = Object.entries(techCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .reduce((acc, [k, v]) => ({ ...acc, [k]: v }), {});

  const topOpportunities = Object.entries(oppCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .reduce((acc, [k, v]) => ({ ...acc, [k]: v }), {});

  return {
    total_leads: leads.length,
    with_email: withEmail,
    with_whatsapp: withWhatsapp,
    with_cnpj: withCnpj,
    avg_lead_score: leadScoreCount > 0 ? Math.round((leadScoreSum / leadScoreCount) * 10) / 10 : 0,
    avg_maturity_score: maturityCount > 0 ? Math.round((maturitySum / maturityCount) * 10) / 10 : 0,
    leads_by_status: byStatus,
    by_status: byStatus,
    leads_by_source: bySource,
    by_source: bySource,
    leads_by_niche: byNiche,
    by_niche: byNiche,
    leads_by_priority: byPriority,
    by_priority: byPriority,
    by_deliverability: byDeliverability,
    top_technologies: topTechnologies,
    top_opportunities: topOpportunities,
    enrichment_success_rate: enrichmentRate,
    drafts_pending: pendingDrafts,
    messages_sent: sentMessages,
    last_runs: lastRuns,
    recent_activity: activity.slice(-10)
  };
}

function getSourcesBreakdown() {
  const leads = loadJSON(FILES.leads);
  const bySource = {};

  leads.forEach(lead => {
    const source = lead.source || 'unknown';
    if (!bySource[source]) {
      bySource[source] = { total: 0, converted: 0, responded: 0, sent: 0 };
    }
    bySource[source].total++;
    if (lead.status === 'converted') bySource[source].converted++;
    if (lead.status === 'responded') bySource[source].responded++;
    if (lead.status === 'sent') bySource[source].sent++;
  });

  Object.keys(bySource).forEach(source => {
    const data = bySource[source];
    data.response_rate = data.total > 0
      ? Math.round((data.responded / data.total) * 10000) / 100
      : 0;
    data.conversion_rate = data.total > 0
      ? Math.round((data.converted / data.total) * 10000) / 100
      : 0;
  });

  return bySource;
}

module.exports = {
  getAllLeads,
  getLeadById,
  addLead,
  updateLead,
  deleteLead,
  getEnrichments,
  addEnrichment,
  getDrafts,
  addDraft,
  updateDraftStatus,
  logActivity,
  getActivityLog,
  getPipelineReport,
  getSourcesBreakdown
};
