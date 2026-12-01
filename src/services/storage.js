/**
 * Serviço de armazenamento JSON para Lead Prospector API
 * Armazena dados em arquivos JSON na pasta data/
 */
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DATA_DIR = path.join(__dirname, '../../data');

// Garantir que o diretório de dados existe
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const FILES = {
  leads: path.join(DATA_DIR, 'leads.json'),
  enrichments: path.join(DATA_DIR, 'enrichments.json'),
  outreach: path.join(DATA_DIR, 'outreach_drafts.json'),
  activity: path.join(DATA_DIR, 'activity_log.json')
};

// --- Funções auxiliares ---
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

function saveJSON(filepath, data) {
  try {
    // Garantir encoding UTF-8 correto no Windows
    const jsonStr = JSON.stringify(data, null, 2);
    fs.writeFileSync(filepath, jsonStr, { encoding: 'utf8' });
  } catch (err) {
    console.error(`Erro ao salvar ${filepath}:`, err.message);
    throw err;
  }
}

function generateId() {
  return uuidv4().slice(0, 8);
}

// --- Leads ---
function getAllLeads(filters = {}) {
  let leads = loadJSON(FILES.leads);

  if (filters.status) {
    leads = leads.filter(l => l.status === filters.status);
  }
  if (filters.source) {
    leads = leads.filter(l => l.source === filters.source);
  }
  if (filters.city) {
    leads = leads.filter(l => l.city && l.city.toLowerCase().includes(filters.city.toLowerCase()));
  }

  return leads;
}

function getLeadById(id) {
  const leads = loadJSON(FILES.leads);
  return leads.find(l => l.id === id) || null;
}

function addLead(leadData) {
  const leads = loadJSON(FILES.leads);

  // Dedup multi-chave: email, phone, company+city, website
  const newEmail = (leadData.email || '').toLowerCase().trim();
  const newPhone = (leadData.phone || '').replace(/\D/g, '');
  const newCompany = (leadData.company || '').toLowerCase().trim();
  const newCity = (leadData.city || '').toLowerCase().trim();
  const newWebsite = (leadData.website || '').toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '').trim();

  const existing = leads.find(l => {
    // Match por email
    if (newEmail && l.email && l.email.toLowerCase().trim() === newEmail) return true;
    // Match por phone (últimos 10 dígitos)
    if (newPhone.length >= 10) {
      const existingPhone = (l.phone || '').replace(/\D/g, '');
      if (existingPhone.length >= 10 && existingPhone.slice(-10) === newPhone.slice(-10)) return true;
    }
    // Match por company + city
    if (newCompany && newCity &&
        l.company?.toLowerCase().trim() === newCompany &&
        l.city?.toLowerCase().trim() === newCity) return true;
    // Match por website
    if (newWebsite && l.website) {
      const existingWebsite = l.website.toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '').trim();
      if (existingWebsite === newWebsite) return true;
    }
    return false;
  });

  if (existing) {
    return { ...existing, _duplicate: true };
  }

  const newLead = {
    id: leadData.id || generateId(),
    name: leadData.name || '',
    company: leadData.company || '',
    role: leadData.role || null,
    email: leadData.email || null,
    phone: leadData.phone || null,
    website: leadData.website || null,
    city: leadData.city || null,
    address: leadData.address || null,
    source: leadData.source || 'manual',
    status: leadData.status || 'new',
    rating: leadData.rating || null,
    reviews: leadData.reviews || null,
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
    email_found: enrichmentData.email_found || null,
    phone_found: enrichmentData.phone_found || null,
    linkedin_url: enrichmentData.linkedin_url || null,
    company_size: enrichmentData.company_size || null,
    industry: enrichmentData.industry || null,
    ig_metrics: enrichmentData.ig_metrics || null,
    pain_hypothesis: enrichmentData.pain_hypothesis || null,
    competitors: enrichmentData.competitors || [],
    website_analysis: enrichmentData.website_analysis || null,
    enrichment_source: enrichmentData.enrichment_source || 'manual',
    confidence_score: enrichmentData.confidence_score || null,
    success: enrichmentData.success !== false,
    error_message: enrichmentData.error_message || null,
    enriched_at: new Date().toISOString()
  };

  enrichments.push(enrichment);
  saveJSON(FILES.enrichments, enrichments);

  // Atualizar status do lead se enriquecimento foi bem-sucedido
  if (enrichment.success) {
    updateLead(enrichment.lead_id, { status: 'enriched' });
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

  // Atualizar status do lead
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

  // Manter apenas últimos 1000 registros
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
function getPipelineReport() {
  const leads = loadJSON(FILES.leads);
  const enrichments = loadJSON(FILES.enrichments);
  const drafts = loadJSON(FILES.outreach);
  const activity = loadJSON(FILES.activity);

  // Métricas de leads
  const byStatus = {};
  const bySource = {};

  leads.forEach(lead => {
    byStatus[lead.status] = (byStatus[lead.status] || 0) + 1;
    bySource[lead.source] = (bySource[lead.source] || 0) + 1;
  });

  // Taxa de sucesso do enrichment
  const successfulEnrichments = enrichments.filter(e => e.success).length;
  const enrichmentRate = enrichments.length > 0
    ? Math.round((successfulEnrichments / enrichments.length) * 10000) / 100
    : 0;

  // Drafts e mensagens
  const pendingDrafts = drafts.filter(d => d.status === 'draft').length;
  const sentMessages = drafts.filter(d => d.status === 'sent').length;

  // Últimas atividades por agente
  const lastRuns = {};
  for (let i = activity.length - 1; i >= 0; i--) {
    const agent = activity[i].agent;
    if (!lastRuns[agent]) {
      lastRuns[agent] = activity[i].timestamp;
    }
  }

  return {
    total_leads: leads.length,
    leads_by_status: byStatus,
    leads_by_source: bySource,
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

  // Calcular taxas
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