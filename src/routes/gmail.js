/**
 * Gmail Multi-Account OAuth2 & Outreach Queue Routes
 */
const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const gmailOAuth = require('../services/gmail-oauth');
const outreachBrain = require('../services/outreach-brain');
const { requirePermission } = require('../middleware/auth');

const QUEUE_FILE = path.join(__dirname, '../../data/outreach_queue.json');

function loadOutreachQueue() {
  try {
    if (fs.existsSync(QUEUE_FILE)) {
      return JSON.parse(fs.readFileSync(QUEUE_FILE, 'utf8'));
    }
  } catch (_) {}
  return [];
}

function saveOutreachQueue(q) {
  fs.mkdirSync(path.dirname(QUEUE_FILE), { recursive: true });
  fs.writeFileSync(QUEUE_FILE, JSON.stringify(q, null, 2));
}

// Config (Client ID / Secret)
router.get('/gmail/config', requirePermission('read'), (req, res) => {
  res.json(gmailOAuth.getSafeConfig());
});

router.post('/gmail/config', requirePermission('config'), (req, res) => {
  try {
    const updated = gmailOAuth.updateConfig(req.body || {});
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// OAuth URL & Connected Accounts
router.get('/gmail/oauth/url', requirePermission('config'), (req, res) => {
  try {
    const url = gmailOAuth.buildOAuthUrl();
    res.json({ url });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/gmail/accounts', requirePermission('read'), (req, res) => {
  res.json({ accounts: gmailOAuth.listAccounts() });
});

router.delete('/gmail/accounts/:email', requirePermission('config'), (req, res) => {
  const removed = gmailOAuth.removeAccount(req.params.email);
  res.json({ removed });
});

// Outreach Queue & Memory Stats
router.get('/gmail/queue', requirePermission('read'), (req, res) => {
  const queue = loadOutreachQueue();
  const mem = outreachBrain.loadMemory();
  res.json({
    total: queue.length,
    pending: queue.filter((x) => x.status === 'pending').length,
    sent: queue.filter((x) => x.status === 'sent').length,
    bounced: queue.filter((x) => x.status === 'bounced').length,
    replied: queue.filter((x) => x.status === 'replied').length,
    items: queue,
    experiments: mem.experiments || {},
  });
});

// Send next N pending emails balanced across connected Gmail accounts
router.post('/gmail/send-batch', requirePermission('write'), async (req, res) => {
  const count = Math.min(15, Math.max(1, Number(req.body?.count) || 1));
  const accounts = gmailOAuth.listAccounts().filter((a) => a.active && a.daily_sent_count < a.daily_limit);
  if (accounts.length === 0) {
    return res.status(400).json({ error: 'Nenhuma conta Gmail conectada com cota disponível hoje.' });
  }

  const queue = loadOutreachQueue();
  const results = [];

  for (let i = 0; i < count; i++) {
    const pendingItem = queue.find((x) => x.status === 'pending');
    if (!pendingItem) break;

    const currentAccounts = gmailOAuth
      .listAccounts()
      .filter((a) => a.active && a.daily_sent_count < a.daily_limit)
      .sort((a, b) => a.daily_sent_count - b.daily_sent_count);
    if (currentAccounts.length === 0) break;

    const chosen = currentAccounts[0];
    try {
      const sent = await gmailOAuth.sendGmailMessage({
        accountEmail: chosen.email,
        to: pendingItem.email,
        subject: pendingItem.subject,
        body: pendingItem.body,
      });

      pendingItem.status = 'sent';
      pendingItem.sent_by = sent.sent_by;
      pendingItem.sent_at = new Date().toISOString();
      pendingItem.message_id = sent.message_id;

      outreachBrain.recordOutboundSent({
        email: pendingItem.email,
        company: pendingItem.company,
        website: pendingItem.website,
        linkedin: pendingItem.linkedin,
        whatsapp: pendingItem.whatsapp,
        niche: pendingItem.niche,
        variantId: pendingItem.variant || 'V1_apresentacao_completa',
        sentBy: sent.sent_by,
        subject: pendingItem.subject,
        body: pendingItem.body,
        messageId: sent.message_id,
      });

      results.push({ ok: true, email: pendingItem.email, sent_by: sent.sent_by, message_id: sent.message_id });
    } catch (err) {
      results.push({ ok: false, email: pendingItem.email, error: err.message });
    }
  }

  saveOutreachQueue(queue);
  res.json({ sent_count: results.filter((r) => r.ok).length, results });
});

// Read recent inbox across connected accounts
router.get('/gmail/inbox', requirePermission('read'), async (req, res) => {
  const accounts = gmailOAuth.listAccounts().filter((a) => a.active);
  if (accounts.length === 0) return res.json({ messages: [] });

  const all = [];
  for (const acc of accounts) {
    try {
      const msgs = await gmailOAuth.listRecentInbox(acc.email, 10);
      all.push(...msgs);
    } catch (_) {}
  }
  res.json({ messages: all });
});

module.exports = router;
