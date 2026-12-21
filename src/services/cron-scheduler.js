/**
 * Automated Cron Scheduler & Long-Term Lead Memory
 * - collect: recurring anti-duplication scraping per campaign, skips exhausted city+niche pairs
 * - enrich_ai: recurring enrichment (Site + CNPJ + SMTP) + long-term memory persistence for AI outreach
 */
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const storage = require('./storage');
const { createScrapeJob } = require('./scraper-queue');
const { inspectWebsite } = require('./deep-crawler');
const { enrichCnpj } = require('./sources/cnpj-enricher');
const { validateEmail } = require('./email-validator');
const aiClient = require('./ai-client');

const CRONS_FILE = path.join(__dirname, '../../data/crons.json');
const MEMORY_FILE = path.join(__dirname, '../../data/lead_memory.json');
const EXHAUSTED_FILE = path.join(__dirname, '../../data/exhausted_targets.json');

function readJson(file, fallback) {
  try {
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (_) {}
  return fallback;
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function getTargetKey(campaignId, query, location) {
  return `${campaignId || 'global'}::${String(query || '').trim().toLowerCase()}::${String(location || '').trim().toLowerCase()}`;
}

function isTargetExhausted(campaignId, query, location) {
  const map = readJson(EXHAUSTED_FILE, {});
  return Boolean(map[getTargetKey(campaignId, query, location)]);
}

function markTargetExhausted(campaignId, query, location, reason = 'city_exhausted') {
  const map = readJson(EXHAUSTED_FILE, {});
  map[getTargetKey(campaignId, query, location)] = {
    reason,
    marked_at: new Date().toISOString(),
  };
  writeJson(EXHAUSTED_FILE, map);
}

function clearTargetExhausted(campaignId, query, location) {
  const map = readJson(EXHAUSTED_FILE, {});
  delete map[getTargetKey(campaignId, query, location)];
  writeJson(EXHAUSTED_FILE, map);
}

function getLeadMemory(leadId) {
  const mem = readJson(MEMORY_FILE, {});
  return mem[leadId] || null;
}

function appendLeadMemory(leadId, entry) {
  const mem = readJson(MEMORY_FILE, {});
  const current = mem[leadId] || {
    lead_id: leadId,
    created_at: new Date().toISOString(),
    timeline: [],
    ai_context_summary: null,
  };
  current.timeline.unshift({
    ts: new Date().toISOString(),
    ...entry,
  });
  current.timeline = current.timeline.slice(0, 50);
  if (entry.ai_context_summary) current.ai_context_summary = entry.ai_context_summary;
  current.updated_at = new Date().toISOString();
  mem[leadId] = current;
  writeJson(MEMORY_FILE, mem);
  return current;
}

function listCrons(campaignId = null) {
  const list = readJson(CRONS_FILE, []);
  if (!Array.isArray(list)) return [];
  return campaignId ? list.filter((c) => c.campaign_id === campaignId) : list;
}

function createCron(payload = {}) {
  const list = listCrons();
  const created = {
    id: `cron_${uuidv4().slice(0, 8)}`,
    campaign_id: payload.campaign_id || null,
    name: String(payload.name || (payload.type === 'enrich_ai' ? 'Enriquecimento & Memória IA' : 'Coleta Automática')).trim(),
    type: payload.type === 'enrich_ai' ? 'enrich_ai' : 'collect',
    interval_minutes: Math.max(5, Number(payload.interval_minutes) || 60),
    active: payload.active !== false,
    config: {
      query: payload.query || '',
      location: payload.location || '',
      niche: payload.niche || null,
      maxResults: Number(payload.maxResults) === 0 ? 0 : Number(payload.maxResults) || 50,
      filters: payload.filters || {},
    },
    last_run_at: null,
    last_status: 'idle',
    last_summary: null,
    created_at: new Date().toISOString(),
  };
  list.unshift(created);
  writeJson(CRONS_FILE, list);
  return created;
}

function updateCron(id, patch = {}) {
  const list = listCrons();
  const idx = list.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...patch, updated_at: new Date().toISOString() };
  writeJson(CRONS_FILE, list);
  return list[idx];
}

function deleteCron(id) {
  const list = listCrons();
  const next = list.filter((c) => c.id !== id);
  if (next.length === list.length) return false;
  writeJson(CRONS_FILE, next);
  return true;
}

async function runCronNow(id) {
  const list = listCrons();
  const idx = list.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  const cron = list[idx];

  let summary = '';
  let status = 'completed';

  try {
    if (cron.type === 'collect') {
      if (isTargetExhausted(cron.campaign_id, cron.config.query, cron.config.location)) {
        status = 'skipped_exhausted';
        summary = 'Cidade/nicho já marcado como esgotado; evitando loop duplicado.';
      } else {
        const job = createScrapeJob({
          campaignId: cron.campaign_id,
          query: cron.config.query,
          location: cron.config.location,
          niche: cron.config.niche,
          maxResults: cron.config.maxResults,
          sources: ['google_maps', 'serp_dorks'],
          enrichWebsites: true,
          validateEmails: true,
          filters: cron.config.filters || {},
        });
        summary = `Job ${job.id} enfileirado na coleta automática.`;
      }
    } else {
      // enrich_ai: enrich pending leads in campaign & update long-term memory
      const leads = storage.getAllLeads(cron.campaign_id ? { campaign_id: cron.campaign_id } : {});
      const pending = leads.filter((l) => !l.memory_enriched_at).slice(0, 10);
      let enrichedCount = 0;

      for (const lead of pending) {
        let inspection = null;
        if (lead.website) {
          try {
            inspection = await inspectWebsite({ url: lead.website, maxPages: 2, lookupCnpj: true });
          } catch (_) {}
        }
        let cnpjData = null;
        const targetCnpj = lead.cnpj || inspection?.cnpj;
        if (targetCnpj) {
          try {
            cnpjData = await enrichCnpj(targetCnpj);
          } catch (_) {}
        }
        let emailCheck = null;
        const targetEmail = lead.email || inspection?.email_found;
        if (targetEmail) {
          try {
            emailCheck = await validateEmail(targetEmail, { checkSmtp: true, checkAuthDns: true });
          } catch (_) {}
        }

        const deterministicSummary = [
          `Empresa: ${lead.company}`,
          inspection?.analysis?.pain_hypothesis ? `Dor: ${inspection.analysis.pain_hypothesis}` : null,
          cnpjData?.razao_social ? `Razão Social: ${cnpjData.razao_social} (${cnpjData.porte || 'N/A'})` : null,
          emailCheck?.deliverability ? `E-mail: ${emailCheck.deliverability} (${emailCheck.score}/100)` : null,
        ].filter(Boolean).join(' | ');

        let aiGeneratedPitch = null;
        const aiRes = await aiClient.generateText(
          `Analise este lead B2B e gere em no máximo 3 linhas: (1) diagnóstico comercial objetivo e (2) abertura de e-mail consultivo sem clichês.\nDados: ${deterministicSummary}\nOportunidades: ${(inspection?.analysis?.opportunities || lead.opportunities || []).join(', ') || 'nenhuma listada'}`,
          { maxTokens: 240 },
        );
        if (aiRes.ok && aiRes.text) {
          aiGeneratedPitch = aiRes.text;
        }

        appendLeadMemory(lead.id, {
          event: 'cron_enrich_ai',
          ai_context_summary: deterministicSummary,
          ai_generated_pitch: aiGeneratedPitch,
          ai_provider: aiRes.ok ? aiRes.provider : null,
          opportunities: inspection?.analysis?.opportunities || lead.opportunities || [],
        });

        storage.updateLead(lead.id, {
          memory_enriched_at: new Date().toISOString(),
          ...(emailCheck ? { email_deliverability: emailCheck.deliverability, email_score: emailCheck.score } : {}),
          ...(cnpjData?.valid ? { cnpj: cnpjData.cnpj, company_legal_name: cnpjData.razao_social } : {}),
        });
        enrichedCount++;
      }
      summary = `${enrichedCount} lead(s) enriquecido(s) e gravado(s) na memória de longa duração.`;
    }
  } catch (err) {
    status = 'failed';
    summary = err.message;
  }

  list[idx] = {
    ...cron,
    last_run_at: new Date().toISOString(),
    last_status: status,
    last_summary: summary,
  };
  writeJson(CRONS_FILE, list);
  return list[idx];
}

let ticker = null;
function start() {
  if (ticker) return;
  ticker = setInterval(async () => {
    const crons = listCrons().filter((c) => c.active);
    const now = Date.now();
    for (const c of crons) {
      const last = c.last_run_at ? new Date(c.last_run_at).getTime() : 0;
      if (now - last >= c.interval_minutes * 60 * 1000) {
        await runCronNow(c.id).catch(() => {});
      }
    }
  }, 60 * 1000);
}

module.exports = {
  start,
  listCrons,
  createCron,
  updateCron,
  deleteCron,
  runCronNow,
  getLeadMemory,
  appendLeadMemory,
  isTargetExhausted,
  markTargetExhausted,
  clearTargetExhausted,
};
