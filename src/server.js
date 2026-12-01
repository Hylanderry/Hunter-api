/**
 * Lead Prospector API v2.0 - Production Ready
 * Auth tokens + Cache + Dashboard HTML + MCP + Rate Limiting
 */
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');

const leadsRouter = require('./routes/leads');
const reportsRouter = require('./routes/reports');
const emailValidatorRouter = require('./routes/email-validator');
const scraperRouter = require('./routes/scraper');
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

// === DASHBOARD (no auth) ===
app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'dashboard.html'));
});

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
    dashboard: `http://${HOST}:${PORT}/dashboard`,
    auth: 'Bearer token required for /api/* endpoints',
    endpoints: {
      health: '/health',
      dashboard: '/dashboard',
      leads: '/api/leads',
      reports: '/api/reports/pipeline',
      export: '/api/export/xlsx',
      tokens: '/api/tokens',
      cache_stats: '/api/cache/stats',
      validate_email: '/api/validate-email',
      validate_emails_batch: '/api/validate-emails',
      disposable_domains: '/api/validate-email/disposable-domains',
      scrape_run: '/api/scrape/run',
      scrape_status: '/api/scrape/status',
      scrape_enrich: '/api/scrape/enrich',
      scrape_cleanup: '/api/scrape/cleanup',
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

// === XLSX EXPORT ===
app.get('/api/export/xlsx', async (req, res) => {
  try {
    const ExcelJS = require('exceljs');
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('HVAC Leads Miami');

    sheet.columns = [
      { header: 'ID', key: 'id', width: 10 },
      { header: 'Empresa', key: 'company', width: 35 },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'Telefone', key: 'phone', width: 18 },
      { header: 'Website', key: 'website', width: 35 },
      { header: 'Cidade', key: 'city', width: 18 },
      { header: 'Instagram', key: 'instagram', width: 35 },
      { header: 'Facebook', key: 'facebook', width: 35 },
      { header: 'LinkedIn', key: 'linkedin', width: 35 },
      { header: 'Twitter/X', key: 'twitter', width: 35 },
      { header: 'YouTube', key: 'youtube', width: 35 },
      { header: 'TikTok', key: 'tiktok', width: 35 },
      { header: 'Yelp', key: 'yelp', width: 35 },
      { header: 'BBB', key: 'bbb', width: 35 },
      { header: 'Google Rating', key: 'google_rating', width: 14 },
      { header: 'Google Reviews', key: 'google_reviews', width: 14 },
      { header: 'Services', key: 'services', width: 45 },
      { header: 'Tech Stack', key: 'tech_stack', width: 35 },
      { header: 'Years in Business', key: 'years', width: 16 },
      { header: 'License #', key: 'license', width: 18 },
      { header: 'SSL', key: 'ssl', width: 8 },
      { header: 'Digital Maturity', key: 'maturity', width: 16 },
      { header: 'Priority', key: 'priority', width: 12 },
      { header: 'Opportunities', key: 'opportunities', width: 50 },
      { header: 'Confidence', key: 'confidence', width: 12 },
      { header: 'Source', key: 'source', width: 15 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Created', key: 'created_at', width: 22 }
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1B4F72' } };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };

    const leads = storage.getAllLeads();
    for (const lead of leads) {
      const enrichments = storage.getEnrichments(lead.id);
      const enr = enrichments && enrichments.length > 0 ? enrichments[enrichments.length - 1] : {};
      const analysis = enr.analysis || {};
      sheet.addRow({
        id: lead.id, company: lead.company || '', email: enr.email_found || lead.email || '',
        phone: enr.phone_found || lead.phone || '', website: enr.website || '', city: lead.city || '',
        instagram: enr.instagram_url || '', facebook: enr.facebook_url || '', linkedin: enr.linkedin_url || '',
        twitter: enr.twitter_url || '', youtube: enr.youtube_url || '', tiktok: enr.tiktok_url || '',
        yelp: enr.yelp_url || '', bbb: enr.bbb_url || '',
        google_rating: enr.google_rating || null, google_reviews: enr.google_reviews_count || null,
        services: Array.isArray(enr.services_offered) ? enr.services_offered.join(', ') : '',
        tech_stack: Array.isArray(enr.tech_stack) ? enr.tech_stack.join(', ') : '',
        years: enr.years_in_business || null, license: enr.license_number || '',
        ssl: enr.has_ssl ? 'Yes' : 'No', maturity: analysis.digital_maturity_score || null,
        priority: analysis.outreach_priority || '',
        opportunities: Array.isArray(analysis.opportunities) ? analysis.opportunities.join('; ') : '',
        confidence: enr.confidence_score || null, source: lead.source || '', status: lead.status || '',
        created_at: lead.created_at || ''
      });
    }

    sheet.autoFilter = { from: 'A1', to: 'AB1' };
    sheet.views = [{ state: 'frozen', ySplit: 1 }];

    const buffer = await workbook.xlsx.writeBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="hvac-miami-leads-${new Date().toISOString().slice(0,10)}.xlsx"`);
    res.send(buffer);
    storage.logActivity('api', 'xlsx_exported', { count: leads.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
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
  console.log(`🖥️  Dashboard: http://${HOST}:${PORT}/dashboard`);
  console.log(`🔒 Auth: Bearer token (see /dashboard → Tokens tab)`);
  console.log(`🤖 MCP: POST http://${HOST}:${PORT}/mcp`);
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