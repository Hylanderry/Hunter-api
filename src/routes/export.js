/**
 * Export Routes - Multi-format with template selection and segmented filters
 * GET /api/export/:format - Export leads (json, csv, sql, xlsx)
 * GET /api/export/templates - List available templates
 */
const express = require('express');
const router = express.Router();
const { exportLeads, listTemplates } = require('../services/export-engine');
const { requirePermission } = require('../middleware/auth');

router.get('/export/templates', requirePermission('read'), (req, res) => {
  const templates = listTemplates();
  res.json({
    count: templates.length,
    templates,
    formats: ['json', 'csv', 'sql', 'xlsx'],
    usage: 'GET /api/export/:format?template=segmented&niche=clinicas_saude&opportunity=no_ads_pixel'
  });
});

router.get('/export/:format', requirePermission('export'), async (req, res) => {
  try {
    const { format } = req.params;
    const {
      template = 'full',
      status,
      source,
      city,
      niche,
      tech,
      missing_tech,
      opportunity,
      priority,
      min_score,
      min_rating,
      max_rating,
      min_reviews,
      max_reviews,
      has_phone,
      has_whatsapp,
      has_email,
      has_website,
      has_social,
      social_platform,
      has_cnpj,
      campaign_id,
      q,
      limit,
      dialect = 'mysql',
      tableName = 'leads',
      delimiter = ','
    } = req.query;

    const result = await exportLeads(format, {
      template,
      filters: {
        status,
        source,
        city,
        niche,
        tech,
        missing_tech,
        opportunity,
        priority,
        min_score,
        min_rating,
        max_rating,
        min_reviews,
        max_reviews,
        has_phone,
        has_whatsapp,
        has_email,
        has_website,
        has_social,
        social_platform,
        has_cnpj,
        campaign_id,
        q,
        limit
      },
      dialect,
      tableName,
      delimiter
    });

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
