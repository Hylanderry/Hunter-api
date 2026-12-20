/**
 * Campaigns / Workspaces Routes (Self-Hosted)
 * Allows creating, listing and selecting prospecting campaigns with guided steps.
 */
const express = require('express');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();
const { requirePermission } = require('../middleware/auth');
const storage = require('../services/storage');
const { listJobs } = require('../services/scraper-queue');

const CAMPAIGNS_FILE = path.join(__dirname, '../../data/campaigns.json');

function getDefaultCampaigns() {
  return [];
}

function loadCampaigns() {
  try {
    if (fs.existsSync(CAMPAIGNS_FILE)) {
      const list = JSON.parse(fs.readFileSync(CAMPAIGNS_FILE, 'utf8'));
      if (Array.isArray(list)) return list;
    }
  } catch (_) {}
  const defaults = getDefaultCampaigns();
  saveCampaigns(defaults);
  return defaults;
}

function saveCampaigns(list) {
  fs.mkdirSync(path.dirname(CAMPAIGNS_FILE), { recursive: true });
  fs.writeFileSync(CAMPAIGNS_FILE, JSON.stringify(list, null, 2));
}

router.get('/campaigns', requirePermission('read'), (req, res) => {
  const leads = storage.getAllLeads({});
  const allJobs = listJobs(200);
  const campaigns = loadCampaigns().map((c) => {
    const count = leads.filter((l) => l.campaign_id === c.id).length;
    const campJobs = allJobs.filter((j) => j.campaign_id === c.id);
    const lastJob = campJobs[0] || null;
    let status_health = 'green';
    let pending_reason = null;

    if (c.paused) {
      status_health = 'red';
      pending_reason = 'Campanha pausada';
    } else if (lastJob?.exhaustion_state === 'segmentation_too_strict') {
      status_health = 'yellow';
      pending_reason = 'Segmentação restrita: revise os filtros';
    } else if (count === 0 && campJobs.length === 0) {
      status_health = 'yellow';
      pending_reason = 'Aguardando primeira coleta';
    }

    return {
      ...c,
      leads_count: count,
      status_health,
      pending_reason,
    };
  });
  res.json({ campaigns });
});

router.post('/campaigns', requirePermission('write'), (req, res) => {
  const {
    name,
    niche = null,
    query = '',
    location = '',
    limit = 25,
    sources = ['google_maps', 'serp_dorks'],
    validate_emails = true,
    enrich_websites = true,
    optional_apis = {},
  } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Nome da campanha é obrigatório.' });
  }
  const list = loadCampaigns();
  const created = {
    id: `camp_${uuidv4().slice(0, 8)}`,
    name: String(name).trim(),
    niche,
    query: String(query || name).trim(),
    location: String(location || '').trim(),
    limit: Math.min(200, Math.max(5, Number(limit) || 25)),
    sources: Array.isArray(sources) && sources.length > 0 ? sources : ['google_maps', 'serp_dorks'],
    validate_emails: Boolean(validate_emails),
    enrich_websites: Boolean(enrich_websites),
    optional_apis: optional_apis && typeof optional_apis === 'object' ? optional_apis : {},
    current_step: 1,
    created_at: new Date().toISOString(),
  };
  list.unshift(created);
  saveCampaigns(list);
  res.status(201).json({ campaign: created });
});

router.patch('/campaigns/:id', requirePermission('write'), (req, res) => {
  const list = loadCampaigns();
  const idx = list.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Campanha não encontrada.' });
  list[idx] = { ...list[idx], ...(req.body || {}), id: list[idx].id };
  saveCampaigns(list);
  res.json({ campaign: list[idx] });
});

router.delete('/campaigns/:id', requirePermission('delete'), (req, res) => {
  const list = loadCampaigns();
  const next = list.filter((c) => c.id !== req.params.id);
  saveCampaigns(next);
  res.json({ deleted: next.length !== list.length });
});

module.exports = router;
