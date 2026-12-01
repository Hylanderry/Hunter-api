/**
 * Lead Prospector API v2.0 - Production Ready
 * Auth tokens + Cache + MCP + Rate Limiting + Multi-format Export
 */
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
const storage = require('./services/storage');
const { validateEmail } = require('./services/email-validator');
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
      response_time_ms: Date.now() - startTime,
      timestamp: new Date().toISOString(),
      version: '2.0.0',
      cache: cache.getStats()
    });
  } catch (err) {
    res.status(500).json({ status: 'unhealthy', error: err.message });
  }
});

// Root info (no auth)
app.get('/', (req, res) => {
  res.json({
    name: 'Lead Prospector API',
    version: '2.0.0',
    auth: 'Bearer token required for /api/* endpoints',
    endpoints: {
      health: '/health',
      leads: '/api/leads',
      reports: '/api/reports/pipeline',
      tokens: '/api/tokens',
      cache_stats: '/api/cache/stats',
      validate_email: '/api/validate-email',
      validate_emails_batch: '/api/validate-emails',
      disposable_domains: '/api/validate-email/disposable-domains',
      scrape_run: '/api/scrape/run',
      scrape_status: '/api/scrape/status',
      scrape_enrich: '/api/scrape/enrich',
      scrape_cleanup: '/api/scrape/cleanup',
      export_templates: '/api/export/templates',
      export_json: '/api/export/json?template=outreach',
      export_csv: '/api/export/csv?template=crm',
      export_sql: '/api/export/sql?dialect=mysql&template=full',
      export_xlsx: '/api/export/xlsx?template=enrichment',
      mcp: '/mcp'
    }
  });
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

// Headless Scraper (100% invisible, no visible windows)
app.use('/api', scraperRouter);

// Multi-format Export Engine (JSON, CSV, SQL, XLSX + templates)
app.use('/api', exportRouter);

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
    const { method, params } = req.body;

    switch (method) {
      case 'leads_search': {
        const filters = params || {};
        const leads = storage.getAllLeads(filters);
        return res.json({ result: { count: leads.length, leads: leads.slice(0, params?.limit || 50) } });
      }
      case 'leads_create': {
        const lead = storage.addLead(params);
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
        return res.json({ result: enrichment });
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
              { name: 'leads_search', description: 'Search leads with filters (status, source, city)' },
              { name: 'leads_create', description: 'Create a new lead with auto-dedup' },
              { name: 'leads_get', description: 'Get lead details with enrichments' },
              { name: 'enrichment_add', description: 'Add enrichment data to a lead' },
              { name: 'pipeline_report', description: 'Get full pipeline metrics' },
              { name: 'activity_log', description: 'Get recent activity log entries' }
            ]
          }
        });
      }
      default:
        return res.status(400).json({ error: `Unknown method: ${method}`, available: ['leads_search', 'leads_create', 'leads_get', 'enrichment_add', 'pipeline_report', 'activity_log', 'tools_list'] });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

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
app.listen(PORT, HOST, () => {
  // Ensure tokens exist on startup
  loadTokens();

  console.log(`\n🚀 Lead Prospector API v2.0.0`);
  console.log(`📡 http://${HOST}:${PORT}`);
  console.log(`🔒 Auth: Bearer token (tokens em data/api_tokens.json)`);
  console.log(`🤖 MCP: POST http://${HOST}:${PORT}/mcp`);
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

module.exports = app;