/**
 * Lead Prospector API v2.0 (with Advanced Segmented Scraper Engine) - Production Ready
 * Auth tokens + Cache + MCP + Rate Limiting + Multi-format Export + Segmented Scraper Queue
 */
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const leadsRouter = require('./routes/leads');
const reportsRouter = require('./routes/reports');
const emailValidatorRouter = require('./routes/email-validator');
const scraperRouter = require('./routes/scraper');
const exportRouter = require('./routes/export');
const gmailRouter = require('./routes/gmail');
const campaignsRouter = require('./routes/campaigns');
const cronsRouter = require('./routes/crons');
const settingsRouter = require('./routes/settings');
const cronScheduler = require('./services/cron-scheduler');
const gmailOAuth = require('./services/gmail-oauth');

const storage = require('./services/storage');
const { inspectWebsite } = require('./services/deep-crawler');
const { listSignatureCatalog } = require('./services/tech-detector');
const { listNichePresets } = require('./services/lead-scorer');
const { buildSegmentedDorks } = require('./services/sources/serp-dorks');
const { enrichCnpj } = require('./services/sources/cnpj-enricher');
const { createScrapeJob, getJob, getQueueStatus } = require('./services/scraper-queue');

const { authenticate, requirePermission, loadTokens, saveTokens, generateToken } = require('./middleware/auth');
const { cache, cacheMiddleware } = require('./middleware/cache');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '127.0.0.1';

// === SECURITY ===
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.ip === '127.0.0.1' || req.ip === '::1'
});
app.use(limiter);

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '5mb' }));
app.use(morgan('short'));

// === HEALTH CHECK (no auth) ===
app.get('/health', (req, res) => {
  const startTime = Date.now();
  try {
    const leadsCount = storage.getAllLeads().length;
    res.json({
      status: 'healthy',
      uptime: Math.floor(process.uptime()),
      leads_in_db: leadsCount,
      total_leads: leadsCount,
      scraper_queue: getQueueStatus(),
      response_time_ms: Date.now() - startTime,
      timestamp: new Date().toISOString(),
      version: '2.0.0',
      cache: cache.getStats()
    });
  } catch (err) {
    res.status(500).json({ status: 'unhealthy', error: err.message });
  }
});

// === DASHBOARD HTML (no auth) ===
app.get('/dashboard', (req, res) => {
  const report = storage.getPipelineReport();
  const sigCatalog = listSignatureCatalog();
  const queue = getQueueStatus();

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Hunter - Lead Prospector API Dashboard</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #0f172a; color: #e2e8f0; margin: 0; padding: 32px; }
    .container { max-width: 1080px; margin: 0 auto; }
    h1 { color: #38bdf8; margin-bottom: 4px; }
    .sub { color: #94a3b8; margin-bottom: 24px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 16px; margin-bottom: 28px; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 10px; padding: 18px; }
    .card .val { font-size: 28px; font-weight: 700; color: #f8fafc; }
    .card .lbl { font-size: 13px; color: #94a3b8; margin-top: 4px; }
    pre { background: #0b1120; border: 1px solid #1e293b; padding: 14px; border-radius: 8px; overflow-x: auto; color: #7dd3fc; font-size: 13px; }
    .badge { display: inline-block; background: #0369a1; color: #e0f2fe; padding: 3px 8px; border-radius: 99px; font-size: 12px; margin: 2px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🎯 Hunter — Lead Prospector API</h1>
    <div class="sub">Self-Hosted Segmented Scraper, System Detector (${sigCatalog.total_signatures}+ signatures), CNPJ & WhatsApp Enricher</div>
    <div class="grid">
      <div class="card"><div class="val">${report.total_leads}</div><div class="lbl">Total de Leads</div></div>
      <div class="card"><div class="val">${report.enrichment_success_rate}%</div><div class="lbl">Taxa de Enriquecimento</div></div>
      <div class="card"><div class="val">${sigCatalog.total_signatures}</div><div class="lbl">Assinaturas de Sistemas/Tech</div></div>
      <div class="card"><div class="val">${queue.queued_count + (queue.active_job_id ? 1 : 0)}</div><div class="lbl">Jobs Ativos / Fila</div></div>
    </div>
    <div class="card">
      <h3>Endpoints de Scraping Avançado e Segmentado</h3>
      <pre>POST /api/scrape/jobs           # Inicia busca segmentada (Maps + SERP Dorks + Filtros de Sistema/Nicho)
GET  /api/scrape/jobs/:id       # Progresso em tempo real, funil e leads filtrados
POST /api/scrape/inspect        # Raio-X profundo de site/sistema (Multi-página + Subdomínios + CNPJ + Score)
POST /api/scrape/dorks/preview  # Gera Dorks segmentados por nicho, cidade e sistema
GET  /api/scrape/presets        # Lista presets de nicho, categorias de sistemas e tags de oportunidade
GET  /api/scrape/cnpj/:cnpj     # Valida e enriquece CNPJ na Receita (QSA/Sócios, Porte, CNAE)
GET  /api/leads?niche=clinicas_saude&opportunity=no_ads_pixel&has_whatsapp=true</pre>
    </div>
  </div>
</body>
</html>`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(html);
});

// Root: serve Self-Hosted React UI if built, otherwise API info JSON
app.get('/', (req, res) => {
  const indexPath = path.join(__dirname, '..', 'frontend', 'dist', 'index.html');
  if (fs.existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }
  return res.json({
    name: 'Lead Prospector API',
    version: '2.0.0',
    auth: 'Bearer token required for /api/* endpoints',
    endpoints: {
      health: '/health',
      dashboard: '/dashboard',
      leads: '/api/leads',
      reports: '/api/reports/pipeline',
      tokens: '/api/tokens',
      cache_stats: '/api/cache/stats',
      validate_email: '/api/validate-email',
      validate_emails_batch: '/api/validate-emails',
      disposable_domains: '/api/validate-email/disposable-domains',
      scrape_presets: '/api/scrape/presets',
      scrape_inspect: '/api/scrape/inspect',
      scrape_dorks_preview: '/api/scrape/dorks/preview',
      scrape_jobs: '/api/scrape/jobs',
      scrape_cnpj: '/api/scrape/cnpj/:cnpj',
      scrape_run: '/api/scrape/run',
      scrape_status: '/api/scrape/status',
      scrape_enrich: '/api/scrape/enrich',
      scrape_cleanup: '/api/scrape/cleanup',
      export_templates: '/api/export/templates',
      export_segmented: '/api/export/xlsx?template=segmented',
      export_json: '/api/export/json?template=outreach',
      export_csv: '/api/export/csv?template=crm',
      export_sql: '/api/export/sql?dialect=mysql&template=full',
      export_xlsx: '/api/export/xlsx?template=enrichment',
      mcp: '/mcp'
    }
  });
});

// === GOOGLE GMAIL OAUTH2 CALLBACK (public redirect from Google) ===
app.get('/api/gmail/oauth/callback', async (req, res) => {
  const { code, error } = req.query;
  if (error) {
    return res.redirect(`/gmail?error=${encodeURIComponent(String(error))}`);
  }
  if (!code) {
    return res.status(400).send('Código OAuth2 ausente.');
  }
  try {
    const { email } = await gmailOAuth.handleOAuthCallback(String(code));
    return res.redirect(`/gmail?connected=${encodeURIComponent(email)}`);
  } catch (err) {
    return res.redirect(`/gmail?error=${encodeURIComponent(err.message)}`);
  }
});

// === LOCAL SELF-HOSTED SESSION BOOTSTRAP (localhost only) ===
app.get('/api/local-session', (req, res) => {
  const host = (req.hostname || '').toLowerCase();
  if (host !== '127.0.0.1' && host !== 'localhost' && host !== '::1') {
    return res.status(403).json({ error: 'Localhost only' });
  }
  const tokens = loadTokens().filter(t => t.active);
  const admin = tokens.find(t => t.role === 'admin') || tokens[0];
  if (!admin) return res.status(404).json({ error: 'No active local token' });
  return res.json({ token: admin.token, role: admin.role });
});

// === AUTHENTICATED API ROUTES ===
app.use('/api', authenticate);

// Cache middleware on read-heavy routes
app.get('/api/leads', cacheMiddleware(60), leadsRouter);
app.get('/api/reports/pipeline', cacheMiddleware(120), reportsRouter);
app.get('/api/reports/activity', cacheMiddleware(30), reportsRouter);
app.get('/api/reports/sources', cacheMiddleware(120), reportsRouter);

// Leads CRUD
app.use('/api/leads', leadsRouter);
app.use('/api/reports', reportsRouter);

// Email Validator (zero external APIs)
app.use('/api', emailValidatorRouter);

// Advanced Segmented & Headless Scraper
app.use('/api', scraperRouter);

// Multi-format Export Engine (JSON, CSV, SQL, XLSX + templates)
app.use('/api', exportRouter);

// Gmail Multi-Account OAuth2 & Outreach Queue
app.use('/api', gmailRouter);

// Campaigns / Workspaces
app.use('/api', campaignsRouter);

// Automated Crons & Long-Term Lead Memory
app.use('/api', cronsRouter);

// Global API & MCP Settings (All Projects)
app.use('/api', settingsRouter);

// === TOKEN MANAGEMENT ===
app.get('/api/tokens', requirePermission('config'), (req, res) => {
  const tokens = loadTokens();
  res.json({ tokens: tokens.map(t => ({ ...t, token: t.token.slice(0, 12) + '...' + t.token.slice(-4) })) });
});

app.post('/api/tokens', requirePermission('config'), (req, res) => {
  const { name, role } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });
  const tokens = loadTokens();
  const newToken = {
    id: name.toLowerCase().replace(/\s+/g, '_'),
    token: generateToken(),
    name,
    role: role || 'agent',
    permissions: role === 'admin' ? ['read', 'write', 'delete', 'config', 'export'] :
                 role === 'viewer' ? ['read'] : ['read', 'write', 'export'],
    created_at: new Date().toISOString(),
    active: true
  };
  tokens.push(newToken);
  saveTokens(tokens);
  storage.logActivity('api', 'token_created', { name, role: newToken.role });
  res.status(201).json(newToken);
});

app.delete('/api/tokens/:id', requirePermission('config'), (req, res) => {
  const tokens = loadTokens();
  const idx = tokens.findIndex(t => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Token not found' });
  tokens[idx].active = false;
  saveTokens(tokens);
  res.json({ message: 'Token deactivated', id: req.params.id });
});

// === CACHE MANAGEMENT ===
app.get('/api/cache/stats', (req, res) => {
  res.json(cache.getStats());
});

app.post('/api/cache/clear', requirePermission('config'), (req, res) => {
  cache.clear();
  storage.logActivity('api', 'cache_cleared', {});
  res.json({ message: 'Cache cleared', stats: cache.getStats() });
});

// === MCP ENDPOINT (Model Context Protocol for AI agents) ===
app.post('/mcp', authenticate, express.json(), async (req, res) => {
  try {
    const gsPath = path.join(__dirname, '..', 'data', 'global_settings.json');
    if (fs.existsSync(gsPath)) {
      const gs = JSON.parse(fs.readFileSync(gsPath, 'utf8'));
      if (gs.mcp_enabled === false) {
        return res.status(403).json({ error: 'Servidor MCP desativado nas Configurações Gerais.' });
      }
    }
    const { method, params } = req.body;

    switch (method) {
      case 'leads_search': {
        const filters = params || {};
        const leads = storage.getAllLeads(filters);
        return res.json({ result: { count: leads.length, leads: leads.slice(0, params?.limit || 50) } });
      }
      case 'leads_create': {
        const lead = storage.addLead(params);
        cache.clear();
        storage.logActivity('mcp', 'lead_created', { lead_id: lead.id, company: lead.company });
        return res.json({ result: lead });
      }
      case 'leads_get': {
        const lead = storage.getLeadById(params.id);
        if (!lead) return res.status(404).json({ error: 'Lead not found' });
        const enrichments = storage.getEnrichments(params.id);
        return res.json({ result: { ...lead, enrichments } });
      }
      case 'enrichment_add': {
        const enrichment = storage.addEnrichment(params);
        cache.clear();
        return res.json({ result: enrichment });
      }
      case 'scrape_presets': {
        return res.json({
          result: {
            niches: listNichePresets(),
            technologies: listSignatureCatalog()
          }
        });
      }
      case 'scrape_inspect': {
        if (!params?.url) return res.status(400).json({ error: 'params.url is required' });
        const inspection = await inspectWebsite(params.url, params);
        return res.json({ result: inspection });
      }
      case 'scrape_dorks_preview': {
        return res.json({ result: { dorks: buildSegmentedDorks(params || {}) } });
      }
      case 'scrape_job_start': {
        const job = createScrapeJob(params || {});
        return res.json({ result: { job_id: job.id, status: job.status, config: job.config } });
      }
      case 'scrape_job_status': {
        if (!params?.job_id) return res.status(400).json({ error: 'params.job_id is required' });
        const job = getJob(params.job_id);
        if (!job) return res.status(404).json({ error: 'Job not found' });
        return res.json({ result: job });
      }
      case 'cnpj_lookup': {
        if (!params?.cnpj) return res.status(400).json({ error: 'params.cnpj is required' });
        const data = await enrichCnpj(params.cnpj);
        return res.json({ result: data });
      }
      case 'pipeline_report': {
        const report = storage.getPipelineReport();
        return res.json({ result: report });
      }
      case 'activity_log': {
        const entries = storage.getActivityLog(params?.limit || 50);
        return res.json({ result: { count: entries.length, entries } });
      }
      case 'tools_list': {
        return res.json({
          result: {
            tools: [
              { name: 'leads_search', description: 'Search leads with advanced filters (status, source, city, niche, tech, missing_tech, opportunity, has_whatsapp, min_score, q)' },
              { name: 'leads_create', description: 'Create a new lead with multi-key auto-dedup' },
              { name: 'leads_get', description: 'Get lead details with enrichments' },
              { name: 'enrichment_add', description: 'Add enrichment data to a lead' },
              { name: 'scrape_presets', description: 'List niche presets and 95+ system/tech signatures' },
              { name: 'scrape_inspect', description: 'Deep X-Ray of a website/system (multi-page, tech stack, WhatsApp, CNPJ, subdomains, score)' },
              { name: 'scrape_dorks_preview', description: 'Generate segmented Dorks for niche, city, system, and social channels' },
              { name: 'scrape_job_start', description: 'Start a concurrent segmented scraping job (discover, urls, re_enrich)' },
              { name: 'scrape_job_status', description: 'Check status, progress and leads of a scrape job' },
              { name: 'cnpj_lookup', description: 'Validate and enrich Brazilian CNPJ corporate data' },
              { name: 'pipeline_report', description: 'Get full pipeline metrics including niches, technologies and opportunities' },
              { name: 'activity_log', description: 'Get recent activity log entries' }
            ]
          }
        });
      }
      default:
        return res.status(400).json({
          error: `Unknown method: ${method}`,
          available: [
            'leads_search', 'leads_create', 'leads_get', 'enrichment_add',
            'scrape_presets', 'scrape_inspect', 'scrape_dorks_preview',
            'scrape_job_start', 'scrape_job_status', 'cnpj_lookup',
            'pipeline_report', 'activity_log', 'tools_list'
          ]
        });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// === SELF-HOSTED FRONTEND STATIC SERVING (frontend/dist) ===
const FRONTEND_DIST = path.join(__dirname, '..', 'frontend', 'dist');
const FRONTEND_INDEX = path.join(FRONTEND_DIST, 'index.html');
if (fs.existsSync(FRONTEND_INDEX)) {
  app.use(express.static(FRONTEND_DIST));
  app.get(/^\/(?!api|health|mcp|dashboard).*/, (req, res) => {
    res.sendFile(FRONTEND_INDEX);
  });
}

// === ERROR HANDLING ===
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  storage.logActivity('api', 'error', { path: req.path, method: req.method, error: err.message }, false);
  res.status(500).json({ error: 'Internal server error' });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not found', path: req.path });
});

// === START ===
if (require.main === module) {
  app.listen(PORT, HOST, () => {
    loadTokens();
    cronScheduler.start();

    console.log(`\n🚀 Lead Prospector API v2.0.0 (Segmented Scraper Engine)`);
    console.log(`📡 http://${HOST}:${PORT}`);
    console.log(`🖥️  Dashboard: http://${HOST}:${PORT}/dashboard`);
    console.log(`🔒 Auth: Bearer token (tokens em data/api_tokens.json)`);
    console.log(`🤖 MCP: POST http://${HOST}:${PORT}/mcp`);
    console.log(`🔎 Segmented Scraper: POST http://${HOST}:${PORT}/api/scrape/jobs | /api/scrape/inspect`);
    console.log(`📤 Export: JSON, CSV, SQL, XLSX via /api/export/:format`);
    console.log(`⚡ Cache: In-memory TTL`);
    console.log(`🛡️  Security: Helmet + Rate Limit + CORS\n`);

    storage.logActivity('api', 'server_started', { host: HOST, port: PORT, version: '2.0.0' });
  });

  process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down...');
    storage.logActivity('api', 'server_stopped');
    process.exit(0);
  });
}

module.exports = app;
