/**
 * Rotas de Relatórios - Dashboard e métricas do pipeline
 */
const express = require('express');
const router = express.Router();
const storage = require('../services/storage');

// GET /api/reports/pipeline - Relatório completo do pipeline
router.get('/pipeline', (req, res) => {
  try {
    const campaignId = req.query.campaign_id ? String(req.query.campaign_id) : null;
    const report = storage.getPipelineReport(campaignId);
    res.json(report);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/reports/activity - Log de atividades
router.get('/activity', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const entries = storage.getActivityLog(limit);

    res.json({
      count: entries.length,
      entries
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/reports/drafts - Drafts de outreach
router.get('/drafts', (req, res) => {
  try {
    const { status } = req.query;
    const drafts = storage.getDrafts(status || null);

    res.json({
      count: drafts.length,
      drafts
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/reports/sources - Breakdown por fonte
router.get('/sources', (req, res) => {
  try {
    const breakdown = storage.getSourcesBreakdown();
    res.json(breakdown);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/reports/drafts/:id/approve - Aprovar draft
router.post('/drafts/:id/approve', (req, res) => {
  try {
    const result = storage.updateDraftStatus(req.params.id, 'approved');

    if (!result) {
      return res.status(404).json({ error: 'Draft não encontrado' });
    }

    storage.logActivity('api', 'draft_approved', { draft_id: req.params.id });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/reports/drafts/:id/sent - Marcar como enviado
router.post('/drafts/:id/sent', (req, res) => {
  try {
    const result = storage.updateDraftStatus(req.params.id, 'sent');

    if (!result) {
      return res.status(404).json({ error: 'Draft não encontrado' });
    }

    storage.logActivity('api', 'message_sent', { draft_id: req.params.id });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;