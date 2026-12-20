/**
 * Advanced Segmented Scraper Routes
 * Retrocompatível com v2.0 (/scrape/run, /scrape/status, /scrape/enrich, /scrape/cleanup)
 * + Novos endpoints avançados:
 *   - GET  /api/scrape/presets         -> Presets de nicho, catálogo de 95+ tecnologias/sistemas e filtros
 *   - POST /api/scrape/inspect         -> Raio-X profundo de site/sistema (multi-página + subdomínios + CNPJ + score)
 *   - POST /api/scrape/dorks/preview   -> Gerador de Dorks segmentados por nicho/sistema/cidade/rede social
 *   - POST /api/scrape/jobs            -> Enfileirar job segmentado (Google Maps + SERP Dorks + URLs + Re-enrich)
 *   - GET  /api/scrape/jobs            -> Listar histórico e progresso dos jobs
 *   - GET  /api/scrape/jobs/:id        -> Detalhes completos, funil de rejeição e leads coletados do job
 *   - POST /api/scrape/jobs/:id/cancel -> Cancelar job ativo ou na fila
 *   - GET  /api/scrape/cnpj/:cnpj      -> Validar e enriquecer CNPJ na Receita (BrasilAPI / CNPJ.ws)
 */
const express = require('express');
const router = express.Router();

const { runScrapePipeline, enrichWebsite, closeBrowser } = require('../services/headless-scraper');
const { inspectWebsite } = require('../services/deep-crawler');
const { listSignatureCatalog } = require('../services/tech-detector');
const { listNichePresets } = require('../services/lead-scorer');
const { buildSegmentedDorks, SYSTEM_FOOTPRINTS } = require('../services/sources/serp-dorks');
const { enrichCnpj } = require('../services/sources/cnpj-enricher');
const { createScrapeJob, getJob, listJobs, cancelJob, getQueueStatus, processCandidate } = require('../services/scraper-queue');
const { requirePermission } = require('../middleware/auth');
const { cache } = require('../middleware/cache');
const storage = require('../services/storage');

let lastRun = null;
let isRunning = false;

const SUPPORTED_OPPORTUNITY_TAGS = [
  'no_website',
  'link_aggregator_only',
  'no_ssl',
  'not_mobile_friendly',
  'weak_seo',
  'slow_website',
  'no_analytics',
  'no_ads_pixel',
  'runs_paid_ads',
  'no_chat_widget',
  'no_crm_automation',
  'no_scheduling_system',
  'legacy_cms_or_builder',
  'high_reputation_low_digital',
  'has_whatsapp',
  'has_email',
  'has_cnpj',
  'has_subdomains'
];

// === 1. METADATA & PRESETS CATALOG ===
router.get('/scrape/presets', requirePermission('read'), (req, res) => {
  res.json({
    niches: listNichePresets(),
    technologies: listSignatureCatalog(),
    system_footprints: Object.keys(SYSTEM_FOOTPRINTS),
    opportunity_tags: SUPPORTED_OPPORTUNITY_TAGS,
    available_sources: ['google_maps', 'serp_dorks'],
    available_channels: ['web', 'instagram', 'linkedin', 'subdomains'],
    supported_modes: ['discover', 'urls', 're_enrich'],
    filter_schema: {
      requiredTech: 'string[] (ex: ["WordPress", "Shopify"])',
      missingTech: 'string[] (ex: ["Meta Pixel", "RD Station"])',
      requiredCategories: 'string[] (ex: ["ecommerce"])',
      missingCategories: 'string[] (ex: ["scheduling_vertical", "chat_support"])',
      opportunityTags: 'string[] (ex: ["no_ads_pixel", "high_reputation_low_digital"])',
      hasWhatsapp: 'boolean',
      hasEmail: 'boolean',
      hasWebsite: 'boolean',
      hasCnpj: 'boolean',
      minRating: 'number (ex: 4.3)',
      minReviews: 'number (ex: 15)',
      minLeadScore: 'number (0-100)',
      maxMaturityScore: 'number (0-100)',
      mustContainKeywords: 'string[]',
      excludeKeywords: 'string[]'
    }
  });
});

// === 2. DEEP WEBSITE / SYSTEM X-RAY INSPECTOR ===
router.post('/scrape/inspect', requirePermission('write'), async (req, res) => {
  const {
    url,
    maxPages = 4,
    checkSubdomains = true,
    lookupCnpj = true,
    forceBrowser = false,
    niche = null,
    keywords = [],
    saveLead = false,
    company = null,
    city = null
  } = req.body;

  if (!url) {
    return res.status(400).json({ error: 'url is required' });
  }

  try {
    if (saveLead) {
      const outcome = await processCandidate(
        {
          company: company || null,
          name: company || null,
          website: url,
          city: city || null,
          source: 'deep_inspector'
        },
        {
          enrichWebsites: true,
          maxPagesPerSite: maxPages,
          checkSubdomains,
          lookupCnpj,
          validateEmails: true,
          forceBrowser,
          niche,
          keywords
        }
      );
      cache.clear();
      return res.json(outcome);
    }

    const inspection = await inspectWebsite(url, {
      maxPages,
      checkSubdomains,
      forceBrowser,
      niche,
      keywords
    });

    if (lookupCnpj && inspection.cnpj) {
      inspection.cnpj_details = await enrichCnpj(inspection.cnpj);
    }

    res.json(inspection);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// === 3. SEGMENTED DORKS PREVIEW ===
router.post('/scrape/dorks/preview', requirePermission('read'), (req, res) => {
  const dorks = buildSegmentedDorks(req.body || {});
  res.json({
    count: dorks.length,
    dorks
  });
});

// === 4. CONCURRENT SEGMENTED SCRAPE JOBS ===
router.post('/scrape/jobs', requirePermission('write'), (req, res) => {
  const body = req.body || {};
  const mode = body.mode || 'discover';

  if (mode === 'discover' && !body.query && !body.niche && !body.targetSystem && !(body.customDorks && body.customDorks.length)) {
    return res.status(400).json({
      error: 'Informe ao menos um de: query, niche, targetSystem ou customDorks para o modo discover'
    });
  }

  if (mode === 'urls' && (!Array.isArray(body.urls) || body.urls.length === 0)) {
    return res.status(400).json({ error: 'Informe um array não-vazio em "urls" para o modo urls' });
  }

  const job = createScrapeJob(body);
  res.status(202).json({
    message: 'Segmented scrape job queued',
    job,
    job_id: job.id,
    status: job.status,
    mode: job.config.mode,
    check_status: `GET /api/scrape/jobs/${job.id}`
  });
});

router.get('/scrape/jobs', requirePermission('read'), (req, res) => {
  const limit = parseInt(req.query.limit, 10) || 25;
  const campaignId = req.query.campaign_id ? String(req.query.campaign_id) : null;
  res.json({
    queue: getQueueStatus(),
    jobs: listJobs(limit, campaignId)
  });
});

router.get('/scrape/jobs/:id', requirePermission('read'), (req, res) => {
  const job = getJob(req.params.id);
  if (!job) {
    return res.status(404).json({ error: 'Job não encontrado' });
  }
  res.json(job);
});

router.post('/scrape/jobs/:id/cancel', requirePermission('write'), (req, res) => {
  const job = cancelJob(req.params.id);
  if (!job) {
    return res.status(404).json({ error: 'Job não encontrado' });
  }
  res.json({
    message: `Job ${job.id} status: ${job.status}`,
    job_id: job.id,
    status: job.status
  });
});

// === 5. DIRECT CNPJ CORPORATE LOOKUP ===
router.get('/scrape/cnpj/:cnpj', requirePermission('read'), async (req, res) => {
  try {
    const data = await enrichCnpj(req.params.cnpj);
    if (!data.valid) {
      return res.status(400).json(data);
    }
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// === 6. LEGACY V2.0 COMPATIBLE ROUTES ===
router.post('/scrape/run', requirePermission('write'), async (req, res) => {
  if (isRunning) {
    return res.status(429).json({
      error: 'Scraper already running. Wait for current run to finish or use POST /api/scrape/jobs for queued execution.'
    });
  }

  const { query, location = '', niche = null, maxResults = 20, enrichWebsites = true, validateEmails = true } = req.body;

  if (!query) {
    return res.status(400).json({ error: 'query is required' });
  }

  isRunning = true;
  lastRun = { started_at: new Date().toISOString(), query, status: 'running' };

  runScrapePipeline({ query, location, niche, maxResults, enrichWebsites, validateEmails })
    .then(report => {
      lastRun = { ...lastRun, ...report, status: 'completed' };
      isRunning = false;
      cache.clear();
      storage.logActivity('scraper', 'run_completed', {
        query, created: report.created, duplicates: report.duplicates_filtered
      });
    })
    .catch(err => {
      lastRun = { ...lastRun, status: 'failed', error: err.message };
      isRunning = false;
    });

  res.json({
    message: 'Scraper started (headless, no visible windows)',
    query,
    status: 'running',
    check_status: 'GET /api/scrape/status'
  });
});

router.get('/scrape/status', requirePermission('read'), (req, res) => {
  res.json({
    is_running: isRunning,
    queue: getQueueStatus(),
    last_run: lastRun || { status: 'never_run' },
    browser_mode: 'hybrid_http_plus_headless_stealth',
    visible_windows: 0,
    note: 'Hybrid HTTP + Stealth Headless Chrome in background with zero visible UI'
  });
});

router.post('/scrape/enrich', requirePermission('write'), async (req, res) => {
  const { url, maxPages = 4, checkSubdomains = false, niche = null, forceBrowser = false } = req.body;
  if (!url) return res.status(400).json({ error: 'url is required' });

  try {
    const result = await enrichWebsite(url, { maxPages, checkSubdomains, niche, forceBrowser });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/scrape/cleanup', requirePermission('config'), async (req, res) => {
  await closeBrowser();
  res.json({ message: 'Headless browser closed', browser_active: false });
});

module.exports = router;
