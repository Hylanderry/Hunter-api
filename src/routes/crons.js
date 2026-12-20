const express = require('express');
const router = express.Router();
const { requirePermission } = require('../middleware/auth');
const cronScheduler = require('../services/cron-scheduler');

router.get('/crons', requirePermission('read'), (req, res) => {
  const campaignId = req.query.campaign_id ? String(req.query.campaign_id) : null;
  res.json({ crons: cronScheduler.listCrons(campaignId) });
});

router.post('/crons', requirePermission('write'), (req, res) => {
  const cron = cronScheduler.createCron(req.body || {});
  res.status(201).json({ cron });
});

router.patch('/crons/:id', requirePermission('write'), (req, res) => {
  const updated = cronScheduler.updateCron(req.params.id, req.body || {});
  if (!updated) return res.status(404).json({ error: 'Cron não encontrado' });
  res.json({ cron: updated });
});

router.post('/crons/:id/run', requirePermission('write'), async (req, res) => {
  const cron = await cronScheduler.runCronNow(req.params.id);
  if (!cron) return res.status(404).json({ error: 'Cron não encontrado' });
  res.json({ cron });
});

router.delete('/crons/:id', requirePermission('write'), (req, res) => {
  const ok = cronScheduler.deleteCron(req.params.id);
  if (!ok) return res.status(404).json({ error: 'Cron não encontrado' });
  res.json({ deleted: true });
});

router.get('/memory/:leadId', requirePermission('read'), (req, res) => {
  res.json({ memory: cronScheduler.getLeadMemory(req.params.leadId) });
});

module.exports = router;
