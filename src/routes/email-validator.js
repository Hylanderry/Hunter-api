/**
 * Email Validator Routes
 * POST /api/validate-email - Validate single email
 * POST /api/validate-emails - Batch validate
 * GET /api/validate-email/disposable-domains - List blocked domains
 */
const express = require('express');
const router = express.Router();
const { validateEmail, validateBatch, isDisposable, DISPOSABLE_DOMAINS } = require('../services/email-validator');
const { requirePermission } = require('../middleware/auth');

// Validate single email
router.post('/validate-email', requirePermission('read'), async (req, res) => {
  const {
    email,
    checkSmtp = true,
    checkCatchAll = true,
    checkAuthDns = true,
    strict = false,
    allowCatchAll,
    allowUnknown
  } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  try {
    const opts = { checkSmtp, checkCatchAll, checkAuthDns, strict };
    if (allowCatchAll !== undefined) opts.allowCatchAll = allowCatchAll;
    if (allowUnknown !== undefined) opts.allowUnknown = allowUnknown;
    const result = await validateEmail(email, opts);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Batch validate emails
router.post('/validate-emails', requirePermission('read'), async (req, res) => {
  const {
    emails,
    concurrency = 3,
    checkSmtp = true,
    checkCatchAll = true,
    checkAuthDns = true,
    strict = false
  } = req.body;

  if (!Array.isArray(emails) || emails.length === 0) {
    return res.status(400).json({ error: 'emails array is required' });
  }

  if (emails.length > 50) {
    return res.status(400).json({ error: 'Max 50 emails per batch' });
  }

  try {
    const result = await validateBatch(emails, { concurrency, checkSmtp, checkCatchAll, checkAuthDns, strict });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// List disposable domains count
router.get('/validate-email/disposable-domains', requirePermission('read'), (req, res) => {
  res.json({
    count: DISPOSABLE_DOMAINS.size,
    sample: [...DISPOSABLE_DOMAINS].slice(0, 20),
    note: 'Full list contains ' + DISPOSABLE_DOMAINS.size + ' known disposable/temporary email providers'
  });
});

module.exports = router;