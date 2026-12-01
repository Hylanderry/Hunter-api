/**
 * Rotas de Leads - CRUD completo com dedup e filtros
 */
const express = require('express');
const router = express.Router();
const storage = require('../services/storage');

// GET /api/leads - Listar leads com filtros
router.get('/', (req, res) => {
  try {
    const { status, source, city, limit } = req.query;
    const filters = {};

    if (status) filters.status = status;
    if (source) filters.source = source;
    if (city) filters.city = city;

    let leads = storage.getAllLeads(filters);

    if (limit && !isNaN(limit)) {
      leads = leads.slice(-parseInt(limit));
    }

    res.json({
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

    // Incluir enrichments do lead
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
    const { name, company, role, email, phone, city, source, is_partner_agency, notes, confidence_score } = req.body;

    if (!company) {
      return res.status(400).json({ error: 'Campo "company" é obrigatório' });
    }

    const leadData = {
      name,
      company,
      role,
      email,
      phone,
      city,
      source: source || 'manual',
      is_partner_agency: is_partner_agency || false,
      notes,
      confidence_score
    };

    const result = storage.addLead(leadData);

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
    const updates = req.body;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'Nenhum campo para atualizar' });
    }

    // Remover campos que não devem ser atualizados diretamente
    delete updates.id;
    delete updates.created_at;

    const result = storage.updateLead(req.params.id, updates);

    if (!result) {
      return res.status(404).json({ error: 'Lead não encontrado' });
    }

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
    res.status(201).json(enrichment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;