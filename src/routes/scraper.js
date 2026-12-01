/**
 * Headless Scraper Routes - 100% invisible, no visible browser windows
 * POST /api/scrape/run - Run scrape pipeline (headless, no UI)
 * GET /api/scrape/status - Check scraper status
 * POST /api/scrape/enrich - Enrich single website headlessly
 */
const express = require('express');
const router = express.Router();
const { runScrapePipeline, enrichWebsite, closeBrowser } = require('../services/headless-scraper');
const { requirePermission } = require('../middleware/auth');
const storage = require('../services/storage');

let lastRun = null;
let isRunning = false;

// Run full scrape pipeline (completely headless)
router.post('/scrape/run', requirePermission('write'), async (req, res) => {
 if (isRunning) {
 return res.status(429).json({ error: 'Scraper already running. Wait for current run to finish.' });
 }

 const { query, maxResults = 20, enrichWebsites = true, validateEmails = true } = req.body;

 if (!query) {
 return res.status(400).json({ error: 'query is required' });
 }

 isRunning = true;
 lastRun = { started_at: new Date().toISOString(), query, status: 'running' };

 // Run async so response returns immediately
 runScrapePipeline({ query, maxResults, enrichWebsites, validateEmails })
 .then(report => {
 lastRun = { ...lastRun, ...report, status: 'completed' };
 isRunning = false;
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

// Check scraper status
router.get('/scrape/status', requirePermission('read'), (req, res) => {
 res.json({
 is_running: isRunning,
 last_run: lastRun || { status: 'never_run' },
 browser_mode: 'headless_new',
 visible_windows: 0,
 note: 'All scraping runs in background with zero visible UI'
 });
});

// Enrich single website headlessly
router.post('/scrape/enrich', requirePermission('write'), async (req, res) => {
 const { url } = req.body;
 if (!url) return res.status(400).json({ error: 'url is required' });

 try {
 const result = await enrichWebsite(url);
 res.json(result);
 } catch (err) {
 res.status(500).json({ error: err.message });
 }
});

// Cleanup browser on demand
router.post('/scrape/cleanup', requirePermission('config'), async (req, res) => {
 await closeBrowser();
 res.json({ message: 'Headless browser closed', browser_active: false });
});

module.exports = router;