/**
 * Export Routes - Multi-format with template selection
 * GET /api/export/:format - Export leads (json, csv, sql, xlsx)
 * GET /api/export/templates - List available templates
 */
const express = require('express');
const router = express.Router();
const { exportLeads, listTemplates } = require('../services/export-engine');
const { requirePermission } = require('../middleware/auth');

// List available export templates
router.get('/export/templates', requirePermission('read'), (req, res) => {
 const templates = listTemplates();
 res.json({
 count: templates.length,
 templates,
 formats: ['json', 'csv', 'sql', 'xlsx'],
 usage: 'GET /api/export/:format?template=outreach&status=enriched'
 });
});

// Export leads in any format
router.get('/export/:format', requirePermission('export'), async (req, res) => {
 try {
 const { format } = req.params;
 const {
 template = 'full',
 status,
 source,
 city,
 limit,
 dialect = 'mysql',
 tableName = 'leads',
 delimiter = ','
 } = req.query;

 const result = await exportLeads(format, {
 template,
 filters: { status, source, city, limit },
 dialect,
 tableName,
 delimiter
 });

 // XLSX returns a buffer, others return text
 if (format === 'xlsx') {
 res.setHeader('Content-Type', result.contentType);
 res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
 res.send(result.buffer);
 } else {
 res.setHeader('Content-Type', result.contentType);
 res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
 res.send(result.data);
 }
 } catch (err) {
 res.status(400).json({ error: err.message });
 }
});

module.exports = router;