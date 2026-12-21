/**
 * Unified Optional AI Client (Groq, OpenAI, Anthropic Claude, Google Gemini, Custom OpenAI-Compatible Gateway)
 * Uses axios directly (zero extra SDK bloat). Reads global_settings.json or campaign overrides.
 */
const axios = require('axios');
const fs = require('fs');
const path = require('path');

const SETTINGS_FILE = path.join(__dirname, '../../data/global_settings.json');

function loadGlobalAiConfig() {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      return JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
    }
  } catch (_) {}
  return {};
}

function resolveProviderConfig(override = {}) {
  const globalCfg = loadGlobalAiConfig();
  const provider = (override.ai_provider && override.ai_provider !== 'none')
    ? override.ai_provider
    : (globalCfg.ai_provider || 'none');
  const apiKey = override.ai_api_key || globalCfg.ai_api_key || '';
  const baseUrl = override.ai_base_url || globalCfg.ai_base_url || '';
  const model = override.ai_model || globalCfg.ai_model || '';

  return { provider, apiKey, baseUrl, model };
}

async function generateText(prompt, { system = 'Você é um especialista em prospecção B2B consultiva em português do Brasil. Seja direto, conciso e sem clichês.', override = {}, maxTokens = 400 } = {}) {
  const { provider, apiKey, baseUrl, model } = resolveProviderConfig(override);
  if (!provider || provider === 'none' || !apiKey) {
    return { ok: false, skipped: true, reason: 'Nenhum provedor de IA configurado' };
  }

  try {
    if (provider === 'groq' || provider === 'openai' || provider === 'custom') {
      const endpoint = provider === 'groq'
        ? 'https://api.groq.com/openai/v1/chat/completions'
        : provider === 'openai'
          ? 'https://api.openai.com/v1/chat/completions'
          : `${baseUrl.replace(/\/+$/, '')}/chat/completions`;

      const defaultModel = provider === 'groq'
        ? 'llama-3.3-70b-versatile'
        : 'gpt-4o-mini';

      const res = await axios.post(
        endpoint,
        {
          model: model || defaultModel,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: prompt },
          ],
          temperature: 0.4,
          max_tokens: maxTokens,
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 20000,
        },
      );

      const content = res.data?.choices?.[0]?.message?.content?.trim() || '';
      return {
        ok: true,
        provider,
        model: res.data?.model || model || defaultModel,
        text: content,
        usage: res.data?.usage || null,
      };
    }

    if (provider === 'anthropic') {
      const chosenModel = model || 'claude-3-5-sonnet-latest';
      const res = await axios.post(
        'https://api.anthropic.com/v1/messages',
        {
          model: chosenModel,
          max_tokens: maxTokens,
          system,
          messages: [{ role: 'user', content: prompt }],
        },
        {
          headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'Content-Type': 'application/json',
          },
          timeout: 20000,
        },
      );
      const content = res.data?.content?.[0]?.text?.trim() || '';
      return { ok: true, provider, model: chosenModel, text: content };
    }

    if (provider === 'gemini') {
      const chosenModel = model || 'gemini-2.0-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(chosenModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await axios.post(
        url,
        {
          contents: [{ parts: [{ text: `${system}\n\n${prompt}` }] }],
        },
        { timeout: 20000 },
      );
      const content = res.data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
      return { ok: true, provider, model: chosenModel, text: content };
    }

    return { ok: false, error: `Provedor desconhecido: ${provider}` };
  } catch (err) {
    const msg = err.response?.data?.error?.message || err.response?.data?.message || err.message;
    return { ok: false, provider, error: msg };
  }
}

module.exports = {
  resolveProviderConfig,
  generateText,
};
