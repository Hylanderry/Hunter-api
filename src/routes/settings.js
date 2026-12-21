const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const { requirePermission } = require('../middleware/auth');
const aiClient = require('../services/ai-client');

const SETTINGS_FILE = path.join(__dirname, '../../data/global_settings.json');

const DEFAULT_GLOBAL = {
  ai_provider: 'none',
  ai_api_key: '',
  ai_base_url: '',
  ai_model: '',
  api_enabled: true,
  mcp_enabled: true,
  mcp_endpoint: 'http://127.0.0.1:3000/mcp',
  default_cnpj_provider: 'brasilapi_free',
  updated_at: null,
};

function loadSettings() {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      return { ...DEFAULT_GLOBAL, ...JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')) };
    }
  } catch (_) {}
  return { ...DEFAULT_GLOBAL };
}

function maskKey(k) {
  if (!k || k.length < 8) return k ? '***' : '';
  return `${k.slice(0, 4)}...${k.slice(-4)}`;
}

router.get('/settings/global', requirePermission('read'), (req, res) => {
  const s = loadSettings();
  const dynamicMcp = `${req.protocol}://${req.get('host')}/mcp`;
  res.json({
    ...s,
    mcp_endpoint: dynamicMcp,
    ai_api_key_masked: maskKey(s.ai_api_key),
    has_ai_key: Boolean(s.ai_api_key),
    ai_api_key: undefined,
  });
});

router.post('/settings/global', requirePermission('write'), (req, res) => {
  const current = loadSettings();
  const body = req.body || {};
  const next = {
    ...current,
    ai_provider: body.ai_provider ?? current.ai_provider,
    ai_api_key: body.ai_api_key !== undefined && String(body.ai_api_key).trim() !== ''
      ? String(body.ai_api_key).trim()
      : current.ai_api_key,
    ai_base_url: body.ai_base_url !== undefined ? String(body.ai_base_url).trim() : current.ai_base_url,
    ai_model: body.ai_model !== undefined ? String(body.ai_model).trim() : current.ai_model,
    api_enabled: body.api_enabled !== undefined ? Boolean(body.api_enabled) : current.api_enabled,
    mcp_enabled: body.mcp_enabled !== undefined ? Boolean(body.mcp_enabled) : current.mcp_enabled,
    updated_at: new Date().toISOString(),
  };
  fs.mkdirSync(path.dirname(SETTINGS_FILE), { recursive: true });
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(next, null, 2));
  const dynamicMcp = `${req.protocol}://${req.get('host')}/mcp`;
  res.json({
    ...next,
    mcp_endpoint: dynamicMcp,
    ai_api_key_masked: maskKey(next.ai_api_key),
    has_ai_key: Boolean(next.ai_api_key),
    ai_api_key: undefined,
  });
});

router.post('/settings/test-ai', requirePermission('write'), async (req, res) => {
  const t0 = Date.now();
  const body = req.body || {};
  const result = await aiClient.generateText(
    body.prompt || 'Responda em uma frase curta: Hunter IA conectada e operacional.',
    { override: body, maxTokens: 120 },
  );
  res.status(result.ok ? 200 : 400).json({
    ...result,
    latency_ms: Date.now() - t0,
  });
});

module.exports = router;
