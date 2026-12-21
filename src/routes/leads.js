/**
 * Rotas de Leads - CRUD completo com dedup e filtros segmentados avançados
 */
const express = require('express');
const router = express.Router();
const storage = require('../services/storage');
const { cache } = require('../middleware/cache');

// GET /api/leads - Listar leads com filtros simples e segmentados
router.get('/', (req, res) => {
  try {
    const {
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
    } = req.query;

    const filters = {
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
      q
    };

    let leads = storage.getAllLeads(filters);

    if (limit && !isNaN(limit)) {
      leads = leads.slice(-parseInt(limit, 10));
    }

    res.json({
      total: leads.length,
      count: leads.length,
      leads
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/leads/:id - Obter lead específico
router.get('/:id', (req, res) => {
  try {
    const lead = storage.getLeadById(req.params.id);

    if (!lead) {
      return res.status(404).json({ error: 'Lead não encontrado' });
    }

    const enrichments = storage.getEnrichments(req.params.id);

    res.json({
      ...lead,
      enrichments
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/leads - Criar novo lead (com dedup automático)
router.post('/', (req, res) => {
  try {
    const { company } = req.body;

    if (!company) {
      return res.status(400).json({ error: 'Campo "company" é obrigatório' });
    }

    const result = storage.addLead(req.body);
    cache.clear();

    if (result._duplicate) {
      return res.status(200).json({
        message: 'Lead já existe (dedup)',
        lead: result
      });
    }

    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/leads/:id - Atualizar campos de um lead
router.patch('/:id', (req, res) => {
  try {
    const updates = { ...req.body };

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'Nenhum campo para atualizar' });
    }

    delete updates.id;
    delete updates.created_at;

    const result = storage.updateLead(req.params.id, updates);

    if (!result) {
      return res.status(404).json({ error: 'Lead não encontrado' });
    }

    cache.clear();
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/leads/:id - Remover lead
router.delete('/:id', (req, res) => {
  try {
    const success = storage.deleteLead(req.params.id);

    if (!success) {
      return res.status(404).json({ error: 'Lead não encontrado' });
    }

    cache.clear();
    res.json({ message: 'Lead removido com sucesso' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/leads/:id/enrichments - Adicionar enriquecimento
router.post('/:id/enrichments', (req, res) => {
  try {
    const lead = storage.getLeadById(req.params.id);

    if (!lead) {
      return res.status(404).json({ error: 'Lead não encontrado' });
    }

    const enrichmentData = {
      lead_id: req.params.id,
      ...req.body
    };

    const enrichment = storage.addEnrichment(enrichmentData);
    cache.clear();
    res.status(201).json(enrichment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
