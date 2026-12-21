/**
 * Concurrent Scraper Job Queue & Segmented Pipeline Orchestrator
 * Supports:
 *  - Multi-job queue with persistent history (data/scrape_jobs.json)
 *  - Modes: 'discover' (Maps + SERP Dorks), 'urls' (target domain list), 're_enrich' (upgrade existing DB leads)
 *  - Parallel worker pool (configurable concurrency) + polite jitter + cancellation
 *  - Granular segmentation filters (tech, systems, missing pixels/CRM, opportunity tags, scores, contacts)
 */
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const storage = require('./storage');
const { cache } = require('../middleware/cache');
const { validateEmail } = require('./email-validator');
const { inspectWebsite, extractRootDomain } = require('./deep-crawler');
const { evaluateLead, matchesSegmentation, NICHE_PRESETS } = require('./lead-scorer');
const { discoverFromGoogleMaps, inferCityFromQueryOrLocation } = require('./sources/google-maps');
const { discoverFromSerpDorks } = require('./sources/serp-dorks');
const { enrichCnpj } = require('./sources/cnpj-enricher');

const DATA_DIR = path.join(__dirname, '../../data');
const JOBS_FILE = path.join(DATA_DIR, 'scrape_jobs.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const jobsMap = new Map();
const pendingQueue = [];
const cancelledSet = new Set();
let activeJobId = null;

function loadPersistedJobs() {
  try {
    if (!fs.existsSync(JOBS_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(JOBS_FILE, 'utf8'));
    if (Array.isArray(raw)) {
      for (const j of raw) {
        // Recover interrupted jobs cleanly on restart
        if (j.status === 'running' || j.status === 'queued') {
          j.status = 'interrupted';
        }
        jobsMap.set(j.id, j);
      }
    }
  } catch (_) {}
}

function persistJobs() {
  try {
    const all = Array.from(jobsMap.values()).slice(-100);
    fs.writeFileSync(JOBS_FILE, JSON.stringify(all, null, 2), 'utf8');
  } catch (err) {
    console.error('[ScraperQueue] Error saving jobs:', err.message);
  }
}

loadPersistedJobs();

/**
 * Concurrency-limited async worker pool
 */
async function runWorkerPool(items, concurrency, workerFn, shouldStopFn) {
  const results = [];
  let cursor = 0;
  const workerCount = Math.max(1, Math.min(8, concurrency || 3));

  async function worker() {
    while (cursor < items.length) {
      if (shouldStopFn && shouldStopFn()) break;
      const idx = cursor++;
      const item = items[idx];
      try {
        const res = await workerFn(item, idx);
        results[idx] = res;
      } catch (err) {
        results[idx] = { error: err.message };
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(workerCount, items.length || 1) }, () => worker()));
  return results;
}

/**
 * Normalize & process a single candidate lead through Deep Crawl -> CNPJ -> Email Validation -> Scoring -> Segmentation
 */
async function processCandidate(candidate, config) {
  const {
    enrichWebsites = true,
    maxPagesPerSite = 4,
    checkSubdomains = false,
    lookupCnpj = true,
    validateEmails = true,
    campaignId = null,
    forceBrowser = false,
    niche = null,
    keywords = [],
    filters = {},
    proxyUrl = null,
    dryRun = false,
    existingLeadId = null
  } = config;

  let inspection = {};
  const targetUrl = candidate.website || candidate.landing_url || null;
  const isSocialUrl = targetUrl && (targetUrl.includes('instagram.com') || targetUrl.includes('linkedin.com') || targetUrl.includes('facebook.com'));

  if (enrichWebsites && targetUrl && !isSocialUrl) {
    inspection = await inspectWebsite(targetUrl, {
      maxPages: maxPagesPerSite,
      forceBrowser,
      checkSubdomains,
      niche,
      keywords,
      proxyUrl
    });
  }

  // Merge CNPJ corporate data if discovered
  let cnpjData = null;
  const discoveredCnpj = inspection.cnpj || candidate.cnpj || null;
  if (lookupCnpj && discoveredCnpj) {
    cnpjData = await enrichCnpj(discoveredCnpj);
  }

  const primaryEmail = inspection.email_found || candidate.email || cnpjData?.email_receita || null;
  let emailValidation = null;
  if (validateEmails && primaryEmail) {
    try {
      emailValidation = await validateEmail(primaryEmail, {
        checkSmtp: true,
        checkCatchAll: true,
        checkAuthDns: true,
        smtpTimeout: 5000
      });
    } catch (_) {}
  }

  const companyName = candidate.company || candidate.name || cnpjData?.nome_fantasia || cnpjData?.razao_social || inspection.page_title || extractRootDomain(targetUrl) || 'Empresa Desconhecida';
  const resolvedCity = candidate.city || cnpjData?.municipio || inferCityFromQueryOrLocation(config.query || '', config.location || '') || null;

  const baseLead = {
    name: candidate.name || companyName,
    company: companyName,
    company_legal_name: cnpjData?.razao_social || null,
    category: candidate.category || cnpjData?.cnae_descricao || null,
    role: cnpjData?.socios?.[0]?.qualificacao || candidate.role || null,
    decision_makers: cnpjData?.socios || [],
    email: primaryEmail,
    phone: candidate.phone || inspection.phone_found || cnpjData?.telefone_receita || null,
    whatsapp: inspection.whatsapp || candidate.whatsapp || null,
    whatsapp_url: inspection.whatsapp_url || candidate.whatsapp_url || null,
    cnpj: cnpjData?.cnpj || discoveredCnpj || null,
    company_size: cnpjData?.porte || null,
    website: candidate.website || (isSocialUrl ? null : inspection.website) || null,
    city: resolvedCity,
    uf: cnpjData?.uf || null,
    address: candidate.address || null,
    source: candidate.source || 'segmented_scraper',
    rating: candidate.rating ?? null,
    reviews: candidate.reviews ?? null,
    maps_url: candidate.maps_url || null,
    instagram_url: inspection.instagram_url || candidate.instagram_url || null,
    facebook_url: inspection.facebook_url || candidate.facebook_url || null,
    linkedin_url: inspection.linkedin_url || candidate.linkedin_url || null,
    tiktok_url: inspection.tiktok_url || null,
    youtube_url: inspection.youtube_url || null,
    twitter_url: inspection.twitter_url || null,
    notes: candidate.notes || inspection.meta_description || null
  };

  // Re-evaluate with full merged lead + inspection data (so Maps rating/reviews + website signals combine!)
  const evaluation = evaluateLead(baseLead, inspection, { niche, keywords });

  const fullEnrichment = {
    ...inspection,
    ...evaluation,
    email_found: primaryEmail,
    email_validation: emailValidation,
    phone_found: baseLead.phone,
    whatsapp: baseLead.whatsapp,
    whatsapp_url: baseLead.whatsapp_url,
    cnpj: baseLead.cnpj,
    cnpj_details: cnpjData?.valid ? cnpjData : null,
    google_rating: baseLead.rating,
    google_reviews_count: baseLead.reviews,
    enrichment_source: 'advanced_segmented_scraper',
    confidence_score: inspection.success ? 0.92 : 0.75,
    analysis: {
      digital_maturity_score: evaluation.digital_maturity_score,
      lead_score: evaluation.lead_score,
      outreach_priority: evaluation.outreach_priority,
      opportunity_tags: evaluation.opportunity_tags,
      opportunities: evaluation.opportunities,
      pain_hypothesis: evaluation.pain_hypothesis
    }
  };

  const fullLeadPayload = {
    ...baseLead,
    campaign_id: campaignId || null,
    niche: evaluation.niche,
    tech_stack: inspection.tech_stack || [],
    tech_by_category: inspection.tech_by_category || {},
    systems_detected: inspection.systems_detected || [],
    tracking_audit: inspection.tracking_audit || null,
    email_deliverability: emailValidation?.deliverability || null,
    email_score: emailValidation?.score ?? null,
    email_dns_auth: emailValidation?.steps?.dns_auth ? {
      has_spf: emailValidation.steps.dns_auth.has_spf,
      has_dmarc: emailValidation.steps.dns_auth.has_dmarc
    } : null,
    social_links: inspection.social_links || {},
    social_platforms: inspection.social_platforms || [],
    subdomains: inspection.subdomains || [],
    has_ssl: inspection.has_ssl ?? null,
    digital_maturity_score: evaluation.digital_maturity_score,
    lead_score: evaluation.lead_score,
    outreach_priority: evaluation.outreach_priority,
    opportunity_tags: evaluation.opportunity_tags,
    opportunities: evaluation.opportunities,
    pain_hypothesis: evaluation.pain_hypothesis,
    confidence_score: fullEnrichment.confidence_score
  };

  // Segmentation filter gate
  const segCheck = matchesSegmentation(fullLeadPayload, fullEnrichment, filters);
  if (!segCheck.matches) {
    return {
      status: 'filtered_out',
      reasons: segCheck.reasons,
      preview: {
        company: fullLeadPayload.company,
        website: fullLeadPayload.website,
        tech_stack: fullLeadPayload.tech_stack,
        opportunity_tags: fullLeadPayload.opportunity_tags,
        lead_score: fullLeadPayload.lead_score
      }
    };
  }

  if (dryRun) {
    return {
      status: 'matched_dry_run',
      lead: fullLeadPayload,
      enrichment: fullEnrichment
    };
  }

  // Re-enrich mode updates existing lead directly
  if (existingLeadId) {
    const updated = storage.updateLead(existingLeadId, fullLeadPayload);
    storage.addEnrichment({
      lead_id: existingLeadId,
      ...fullEnrichment
    });
    return { status: 'updated', lead: updated };
  }

  // Standard create + dedup via storage
  const stored = storage.addLead(fullLeadPayload);
  if (stored && stored._duplicate) {
    return { status: 'duplicate', lead: stored };
  }

  storage.addEnrichment({
    lead_id: stored.id,
    ...fullEnrichment
  });

  return { status: 'created', lead: stored };
}

/**
 * Execute a queued job end-to-end
 */
async function executeJob(job) {
  const cfg = job.config;
  job.status = 'running';
  job.started_at = new Date().toISOString();
  persistJobs();

  try {
    let rawCandidates = [];

    // === PHASE 1: CANDIDATE GATHERING ===
    if (cfg.mode === 'urls') {
      const urls = Array.isArray(cfg.urls) ? cfg.urls : [];
      rawCandidates = urls.map(u => ({
        company: extractRootDomain(u) || u,
        name: extractRootDomain(u) || u,
        website: u,
        source: 'direct_url_batch'
      }));
    } else if (cfg.mode === 're_enrich') {
      const existing = storage.getAllLeads({
        status: cfg.leadStatus,
        source: cfg.sourceFilter,
        city: cfg.location
      }).slice(0, cfg.maxResults || 50);

      rawCandidates = existing.map(l => ({
        ...l,
        _existingLeadId: l.id
      }));
    } else {
      // mode === 'discover'
      const preset = cfg.niche && NICHE_PRESETS[cfg.niche] ? NICHE_PRESETS[cfg.niche] : null;
      const effectiveQuery = cfg.query || preset?.defaultSearchTerm || '';
      const sources = Array.isArray(cfg.sources) && cfg.sources.length > 0
        ? cfg.sources
        : (cfg.targetSystem || cfg.customDorks?.length ? ['serp_dorks'] : ['google_maps']);

      if (sources.includes('google_maps') && effectiveQuery) {
        const mapsLeads = await discoverFromGoogleMaps({
          query: effectiveQuery,
          location: cfg.location || '',
          zones: cfg.zones || [],
          maxResults: cfg.maxResults || 25,
          language: cfg.language || 'pt-BR',
          proxyUrl: cfg.proxyUrl || null
        });
        rawCandidates.push(...mapsLeads);
      }

      if (sources.includes('serp_dorks') && (effectiveQuery || cfg.targetSystem || cfg.customDorks?.length)) {
        const serpOut = await discoverFromSerpDorks({
          query: effectiveQuery,
          niche: cfg.niche || null,
          location: cfg.location || '',
          targetSystem: cfg.targetSystem || null,
          channels: cfg.channels || ['web'],
          customDorks: cfg.customDorks || [],
          maxResults: cfg.maxResults || 25
        });
        job.dorks_executed = serpOut.dorks_executed;
        rawCandidates.push(...serpOut.leads);
      }
    }

    // Deduplicate raw candidates in-batch before crawling (prevents double-crawling across sources)
    const seenInBatch = new Set();
    const dedupedCandidates = [];
    for (const cand of rawCandidates) {
      const webKey = cand.website
        ? `w:${String(cand.website).toLowerCase().trim().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[?#]/)[0].replace(/\/+$/, '')}`
        : null;
      const phoneDigits = String(cand.phone || cand.whatsapp || '').replace(/\D/g, '');
      const phoneKey = phoneDigits.length >= 10 ? `p:${phoneDigits.slice(-10)}` : null;

      if ((webKey && seenInBatch.has(webKey)) || (phoneKey && seenInBatch.has(phoneKey))) {
        job.stats.duplicates_filtered++;
        continue;
      }
      if (webKey) seenInBatch.add(webKey);
      if (phoneKey) seenInBatch.add(phoneKey);
      dedupedCandidates.push(cand);
    }

    job.stats.discovered = dedupedCandidates.length;
    job.progress_pct = dedupedCandidates.length > 0 ? 20 : 100;
    persistJobs();

    // === PHASE 2: PARALLEL DEEP CRAWL, SCORING & SEGMENTATION ===
    let processedCount = 0;
    const candidateTimeoutMs = Math.max(15000, Number(cfg.candidateTimeoutMs) || 35000);

    await runWorkerPool(
      dedupedCandidates,
      cfg.concurrency || 3,
      async (candidate) => {
        if (cancelledSet.has(job.id)) return;

        const outcome = await Promise.race([
          processCandidate(candidate, {
            ...cfg,
            existingLeadId: candidate._existingLeadId || null
          }),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Candidate processing timeout')), candidateTimeoutMs)
          )
        ]);

        processedCount++;
        job.stats.analyzed = processedCount;
        job.progress_pct = Math.min(99, 20 + Math.round((processedCount / dedupedCandidates.length) * 80));

        if (outcome.status === 'created' || outcome.status === 'updated' || outcome.status === 'matched_dry_run') {
          job.stats.matched_segment++;
          if (outcome.status === 'created') job.stats.created++;
          if (outcome.status === 'updated') job.stats.updated++;
          if (job.leads.length < 100) job.leads.push(outcome.lead);
        } else if (outcome.status === 'duplicate') {
          job.stats.duplicates_filtered++;
        } else if (outcome.status === 'filtered_out') {
          job.stats.filtered_out_by_segment++;
          for (const r of outcome.reasons || []) {
            job.stats.filter_rejection_breakdown[r] = (job.stats.filter_rejection_breakdown[r] || 0) + 1;
          }
          if (job.filtered_samples.length < 15) {
            job.filtered_samples.push({ ...outcome.preview, rejected_by: outcome.reasons });
          }
        }

        // Polite micro-jitter between requests
        if (cfg.delayMs && cfg.delayMs > 0) {
          await new Promise(r => setTimeout(r, cfg.delayMs));
        }
      },
      () => cancelledSet.has(job.id)
    );

    if (cancelledSet.has(job.id)) {
      job.status = 'cancelled';
      cancelledSet.delete(job.id);
    } else {
      job.status = 'completed';
      job.progress_pct = 100;
    }

    // Distinguish genuine city exhaustion vs overly strict segmentation filters
    const discovered = job.stats.discovered || 0;
    const filteredOut = job.stats.filtered_out_by_segment || 0;
    const created = job.stats.created || 0;
    const dupes = job.stats.duplicates_filtered || 0;

    if (job.status === 'completed') {
      if (filteredOut > 0 && (created === 0 || filteredOut / Math.max(1, job.stats.analyzed) >= 0.7)) {
        job.exhaustion_state = 'segmentation_too_strict';
        job.relaxation_suggestions = Object.entries(job.stats.filter_rejection_breakdown || {})
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4)
          .map(([reason, count]) => ({ reason, count }));
      } else if (discovered === 0 || (created === 0 && filteredOut === 0 && dupes >= 0)) {
        job.exhaustion_state = 'city_exhausted';
        job.relaxation_suggestions = [];
        try {
          const exFile = path.join(__dirname, '../../data/exhausted_targets.json');
          const exMap = fs.existsSync(exFile) ? JSON.parse(fs.readFileSync(exFile, 'utf8')) : {};
          const key = `${cfg.campaignId || 'global'}::${String(cfg.query || '').trim().toLowerCase()}::${String(cfg.location || '').trim().toLowerCase()}`;
          exMap[key] = { reason: 'city_exhausted', job_id: job.id, marked_at: new Date().toISOString() };
          fs.mkdirSync(path.dirname(exFile), { recursive: true });
          fs.writeFileSync(exFile, JSON.stringify(exMap, null, 2));
        } catch (_) {}
      } else {
        job.exhaustion_state = 'ok';
        job.relaxation_suggestions = [];
      }
    }

    job.finished_at = new Date().toISOString();
    storage.logActivity('scraper_queue', `job_${job.status}`, {
      job_id: job.id,
      mode: cfg.mode,
      discovered: job.stats.discovered,
      matched: job.stats.matched_segment,
      created: job.stats.created
    });
    persistJobs();
    try { cache.clear(); } catch (_) {}
  } catch (err) {
    job.status = 'failed';
    job.error = err.message;
    job.finished_at = new Date().toISOString();
    storage.logActivity('scraper_queue', 'job_failed', { job_id: job.id, error: err.message }, false);
    persistJobs();
  }
}

async function processQueueLoop() {
  if (activeJobId || pendingQueue.length === 0) return;

  const nextId = pendingQueue.shift();
  const job = jobsMap.get(nextId);
  if (!job || job.status === 'cancelled') {
    return processQueueLoop();
  }

  activeJobId = nextId;
  await executeJob(job);
  activeJobId = null;

  if (pendingQueue.length > 0) {
    setImmediate(processQueueLoop);
  }
}

/**
 * Enqueue a new Segmented Scrape Job
 */
function createScrapeJob(rawConfig = {}) {
  const id = 'job_' + uuidv4().slice(0, 8);
  const mode = ['discover', 'urls', 're_enrich'].includes(rawConfig.mode) ? rawConfig.mode : 'discover';

  const job = {
    id,
    status: 'queued',
    progress_pct: 0,
    created_at: new Date().toISOString(),
    started_at: null,
    finished_at: null,
    config: {
      mode,
      campaignId: rawConfig.campaignId || null,
      query: rawConfig.query || '',
      niche: rawConfig.niche || null,
      location: rawConfig.location || '',
      zones: Array.isArray(rawConfig.zones) ? rawConfig.zones : [],
      sources: rawConfig.sources || null,
      targetSystem: rawConfig.targetSystem || null,
      channels: rawConfig.channels || ['web'],
      customDorks: rawConfig.customDorks || [],
      urls: rawConfig.urls || [],
      maxResults: Number(rawConfig.maxResults) === 0 ? 1000 : Math.min(1000, Math.max(1, Number(rawConfig.maxResults) || 50)),
      unlimited: Number(rawConfig.maxResults) === 0 || Boolean(rawConfig.unlimited),
      concurrency: Math.min(8, Math.max(1, Number(rawConfig.concurrency) || 3)),
      maxPagesPerSite: Math.min(8, Math.max(1, Number(rawConfig.maxPagesPerSite) || 4)),
      enrichWebsites: rawConfig.enrichWebsites !== false,
      checkSubdomains: Boolean(rawConfig.checkSubdomains),
      lookupCnpj: rawConfig.lookupCnpj !== false,
      validateEmails: rawConfig.validateEmails !== false,
      forceBrowser: Boolean(rawConfig.forceBrowser),
      dryRun: Boolean(rawConfig.dryRun),
      language: rawConfig.language || 'pt-BR',
      proxyUrl: rawConfig.proxyUrl || null,
      delayMs: Number(rawConfig.delayMs) || 0,
      keywords: Array.isArray(rawConfig.keywords) ? rawConfig.keywords : [],
      filters: rawConfig.filters || {}
    },
    dorks_executed: [],
    stats: {
      discovered: 0,
      analyzed: 0,
      matched_segment: 0,
      filtered_out_by_segment: 0,
      duplicates_filtered: 0,
      created: 0,
      updated: 0,
      filter_rejection_breakdown: {}
    },
    leads: [],
    filtered_samples: []
  };

  jobsMap.set(id, job);
  pendingQueue.push(id);
  persistJobs();

  setImmediate(processQueueLoop);
  return job;
}

function getJob(jobId) {
  return jobsMap.get(jobId) || null;
}

function listJobs(limit = 25, campaignId = null) {
  let arr = Array.from(jobsMap.values());
  if (campaignId) {
    arr = arr.filter(j => j.config?.campaignId === campaignId);
  }
  return arr
    .slice(-limit)
    .reverse()
    .map(j => ({
      id: j.id,
      campaign_id: j.config?.campaignId || null,
      status: j.status,
      progress_pct: j.progress_pct,
      mode: j.config.mode,
      query: j.config.query || j.config.niche || (j.config.urls?.length ? `${j.config.urls.length} URLs` : 'batch'),
      location: j.config.location || null,
      exhaustion_state: j.exhaustion_state || 'ok',
      relaxation_suggestions: j.relaxation_suggestions || [],
      stats: j.stats,
      created_at: j.created_at,
      finished_at: j.finished_at
    }));
}

function cancelJob(jobId) {
  const job = jobsMap.get(jobId);
  if (!job) return null;

  if (job.status === 'queued') {
    job.status = 'cancelled';
    job.finished_at = new Date().toISOString();
    const idx = pendingQueue.indexOf(jobId);
    if (idx !== -1) pendingQueue.splice(idx, 1);
    persistJobs();
    return job;
  }

  if (job.status === 'running') {
    cancelledSet.add(jobId);
    return { ...job, status: 'cancelling' };
  }

  return job;
}

function getQueueStatus() {
  return {
    active_job_id: activeJobId,
    queued_count: pendingQueue.length,
    total_jobs_tracked: jobsMap.size
  };
}

module.exports = {
  createScrapeJob,
  getJob,
  listJobs,
  cancelJob,
  getQueueStatus,
  processCandidate
};
