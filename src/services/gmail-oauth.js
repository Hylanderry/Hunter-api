/**
 * Google Gmail OAuth2 Multi-Account Service (Self-Hosted)
 * Stores OAuth2 credentials + connected Gmail accounts in data/gmail_accounts.json.
 * Uses pure axios + Gmail REST API v1 so zero extra Google SDK packages are required.
 */
const fs = require('fs');
const path = require('path');
const axios = require('axios');

const DATA_FILE = path.join(__dirname, '../../data/gmail_accounts.json');
const DEFAULT_REDIRECT_URI = 'http://127.0.0.1:3000/api/gmail/oauth/callback';
const SCOPES = [
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/userinfo.email',
];

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function loadStore() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      return {
        client_id: parsed.client_id || '',
        client_secret: parsed.client_secret || '',
        redirect_uri: parsed.redirect_uri || DEFAULT_REDIRECT_URI,
        daily_limit_per_account: Number(parsed.daily_limit_per_account) || 15,
        accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
      };
    }
  } catch (_) {}
  return {
    client_id: '',
    client_secret: '',
    redirect_uri: DEFAULT_REDIRECT_URI,
    daily_limit_per_account: 15,
    accounts: [],
  };
}

function saveStore(store) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2));
  return store;
}

function getSafeConfig() {
  const s = loadStore();
  return {
    configured: Boolean(s.client_id && s.client_secret),
    client_id: s.client_id,
    client_secret_masked: s.client_secret ? `${s.client_secret.slice(0, 6)}...${s.client_secret.slice(-4)}` : '',
    redirect_uri: s.redirect_uri || DEFAULT_REDIRECT_URI,
    daily_limit_per_account: s.daily_limit_per_account || 15,
  };
}

function updateConfig({ client_id, client_secret, redirect_uri, daily_limit_per_account }) {
  const s = loadStore();
  if (typeof client_id === 'string') s.client_id = client_id.trim();
  if (typeof client_secret === 'string' && client_secret.trim()) s.client_secret = client_secret.trim();
  if (typeof redirect_uri === 'string' && redirect_uri.trim()) s.redirect_uri = redirect_uri.trim();
  if (daily_limit_per_account !== undefined) {
    s.daily_limit_per_account = Math.min(50, Math.max(1, Number(daily_limit_per_account) || 15));
  }
  saveStore(s);
  return getSafeConfig();
}

function buildOAuthUrl() {
  const s = loadStore();
  if (!s.client_id || !s.client_secret) {
    throw new Error('Configure Client ID e Client Secret do Google Cloud Console antes de conectar.');
  }
  const params = new URLSearchParams({
    client_id: s.client_id,
    redirect_uri: s.redirect_uri || DEFAULT_REDIRECT_URI,
    response_type: 'code',
    scope: SCOPES.join(' '),
    access_type: 'offline',
    prompt: 'consent select_account',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

async function handleOAuthCallback(code) {
  const s = loadStore();
  if (!s.client_id || !s.client_secret) {
    throw new Error('Client ID / Client Secret não configurados.');
  }

  const tokenResp = await axios.post(
    'https://oauth2.googleapis.com/token',
    new URLSearchParams({
      code,
      client_id: s.client_id,
      client_secret: s.client_secret,
      redirect_uri: s.redirect_uri || DEFAULT_REDIRECT_URI,
      grant_type: 'authorization_code',
    }).toString(),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 15000 }
  );

  const { access_token, refresh_token, expires_in } = tokenResp.data;
  const userInfo = await axios.get('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: { Authorization: `Bearer ${access_token}` },
    timeout: 10000,
  });

  const email = String(userInfo.data.email || '').toLowerCase().trim();
  if (!email) throw new Error('Não foi possível obter o e-mail da conta Google.');

  const idx = s.accounts.findIndex((a) => a.email === email);
  const existing = idx >= 0 ? s.accounts[idx] : {};
  const record = {
    email,
    access_token,
    refresh_token: refresh_token || existing.refresh_token || '',
    expires_at: Date.now() + (Number(expires_in || 3600) * 1000),
    daily_date: existing.daily_date === todayStr() ? existing.daily_date : todayStr(),
    daily_sent_count: existing.daily_date === todayStr() ? (existing.daily_sent_count || 0) : 0,
    connected_at: existing.connected_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
    active: true,
  };

  if (idx >= 0) s.accounts[idx] = record;
  else s.accounts.push(record);
  saveStore(s);

  return { email };
}

function listAccounts() {
  const s = loadStore();
  const today = todayStr();
  return s.accounts.map((a) => ({
    email: a.email,
    active: a.active !== false,
    has_refresh_token: Boolean(a.refresh_token),
    daily_sent_count: a.daily_date === today ? (a.daily_sent_count || 0) : 0,
    daily_limit: s.daily_limit_per_account || 15,
    connected_at: a.connected_at,
  }));
}

function removeAccount(email) {
  const s = loadStore();
  const before = s.accounts.length;
  s.accounts = s.accounts.filter((a) => a.email !== String(email || '').toLowerCase().trim());
  saveStore(s);
  return before !== s.accounts.length;
}

async function getValidAccessToken(accountEmail) {
  const s = loadStore();
  const acc = s.accounts.find((a) => a.email === accountEmail);
  if (!acc) throw new Error(`Conta ${accountEmail} não conectada.`);

  if (acc.access_token && acc.expires_at && Date.now() < acc.expires_at - 60000) {
    return acc.access_token;
  }

  if (!acc.refresh_token) {
    throw new Error(`Conta ${accountEmail} sem refresh_token. Reconecte a conta.`);
  }

  const resp = await axios.post(
    'https://oauth2.googleapis.com/token',
    new URLSearchParams({
      client_id: s.client_id,
      client_secret: s.client_secret,
      refresh_token: acc.refresh_token,
      grant_type: 'refresh_token',
    }).toString(),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 15000 }
  );

  acc.access_token = resp.data.access_token;
  acc.expires_at = Date.now() + (Number(resp.data.expires_in || 3600) * 1000);
  acc.updated_at = new Date().toISOString();
  saveStore(s);
  return acc.access_token;
}

function encodeRawEmail({ from, to, subject, body }) {
  const encodedSubject = `=?UTF-8?B?${Buffer.from(subject, 'utf8').toString('base64')}?=`;
  const lines = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${encodedSubject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    body,
  ];
  return Buffer.from(lines.join('\r\n'), 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function sendGmailMessage({ accountEmail, to, subject, body }) {
  const s = loadStore();
  const today = todayStr();
  const acc = s.accounts.find((a) => a.email === accountEmail);
  if (!acc) throw new Error(`Conta ${accountEmail} não encontrada.`);

  const sentToday = acc.daily_date === today ? (acc.daily_sent_count || 0) : 0;
  if (sentToday >= (s.daily_limit_per_account || 15)) {
    throw new Error(`Limite diário seguro (${s.daily_limit_per_account || 15}) atingido na conta ${accountEmail}.`);
  }

  const token = await getValidAccessToken(accountEmail);
  const raw = encodeRawEmail({ from: accountEmail, to, subject, body });

  const res = await axios.post(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    { raw },
    { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, timeout: 15000 }
  );

  acc.daily_date = today;
  acc.daily_sent_count = sentToday + 1;
  saveStore(s);

  return {
    message_id: res.data.id,
    thread_id: res.data.threadId,
    sent_by: accountEmail,
  };
}

async function listRecentInbox(accountEmail, maxResults = 15) {
  const token = await getValidAccessToken(accountEmail);
  const listRes = await axios.get('https://gmail.googleapis.com/gmail/v1/users/me/messages', {
    params: { q: 'in:inbox newer_than:5d', maxResults },
    headers: { Authorization: `Bearer ${token}` },
    timeout: 12000,
  });

  const ids = (listRes.data.messages || []).slice(0, maxResults);
  const details = await Promise.all(
    ids.map(async (m) => {
      try {
        const msg = await axios.get(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${m.id}`, {
          params: { format: 'metadata', metadataHeaders: ['From', 'Subject', 'Date'] },
          headers: { Authorization: `Bearer ${token}` },
          timeout: 10000,
        });
        const hdrs = msg.data.payload?.headers || [];
        const getH = (name) => (hdrs.find((h) => h.name.toLowerCase() === name) || {}).value || '';
        return {
          id: m.id,
          account: accountEmail,
          from: getH('from'),
          subject: getH('subject'),
          date: getH('date'),
          snippet: msg.data.snippet || '',
        };
      } catch (_) {
        return null;
      }
    })
  );

  return details.filter(Boolean);
}

module.exports = {
  getSafeConfig,
  updateConfig,
  buildOAuthUrl,
  handleOAuthCallback,
  listAccounts,
  removeAccount,
  sendGmailMessage,
  listRecentInbox,
};
