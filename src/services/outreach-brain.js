/**
 * Outreach Brain — Banco de Dados, Buffer Seguro, Memória de Longo Prazo e Aprendizado Contínuo
 *
 * Persiste:
 *  - data/outreach_buffer.json : buffer transacional anti-duplicação e anti-sobrescrita
 *  - data/outreach_memory.json : memória de longo prazo por cliente + métricas de variantes + aprendizados
 */

const fs = require('fs');
const path = require('path');
const { VARIANTS, extractContactName, buildAdaptiveReplyDraft } = require('./sales-psychology');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const BUFFER_FILE = path.join(DATA_DIR, 'outreach_buffer.json');
const MEMORY_FILE = path.join(DATA_DIR, 'outreach_memory.json');

function ensureDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function loadJson(file, fallback) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (_) {
    return fallback;
  }
}

function saveJson(file, data) {
  ensureDir();
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

function createInitialMemory() {
  const experiments = {};
  for (const key of Object.keys(VARIANTS)) {
    experiments[key] = {
      id: key,
      name: VARIANTS[key].name,
      technique: VARIANTS[key].technique,
      sent: 0,
      bounced: 0,
      replies_total: 0,
      replies_positive: 0,
      replies_objection: 0,
      reply_rate: 0
    };
  }

  return {
    version: 2,
    updated_at: new Date().toISOString(),
    clients: {},
    experiments,
    experiments_by_niche: {},
    learnings: [
      {
        date: '2026-12-10',
        source: 'Franklin Roulf <franklin@agenciamodigital.com.br>',
        lesson: 'Evitar apontar erros técnicos automáticos no primeiro contato; falso-positivos geram atrito. Usar apresentação limpa + técnicas de SPIN/micro-compromisso.'
      },
      {
        date: '2026-12-10',
        source: 'skorch000@gmail.com',
        lesson: 'Manter nome de exibição profissional (Nicolas Ackley | Trax Company) em todas as contas remetentes.'
      }
    ]
  };
}

function loadMemory() {
  const mem = loadJson(MEMORY_FILE, null);
  if (!mem || !mem.clients) {
    const fresh = createInitialMemory();
    saveJson(MEMORY_FILE, fresh);
    return fresh;
  }
  // Garante novas variantes registradas caso adicionadas depois
  for (const key of Object.keys(VARIANTS)) {
    if (!mem.experiments[key]) {
      mem.experiments[key] = {
        id: key,
        name: VARIANTS[key].name,
        technique: VARIANTS[key].technique,
        sent: 0,
        bounced: 0,
        replies_total: 0,
        replies_positive: 0,
        replies_objection: 0,
        reply_rate: 0
      };
    }
  }
  return mem;
}

function saveMemory(mem) {
  mem.updated_at = new Date().toISOString();
  saveJson(MEMORY_FILE, mem);
}

function loadBuffer() {
  return loadJson(BUFFER_FILE, []);
}

function saveBuffer(buf) {
  saveJson(BUFFER_FILE, buf);
}

/**
 * Seleciona a melhor variante usando Bandit (70% melhor performance, 30% exploração de novas variantes).
 */
function pickAdaptiveVariant(mem = loadMemory(), niche = null) {
  const keys = Object.keys(VARIANTS);
  const nicheKey = niche ? String(niche).toLowerCase().trim() : null;
  const nicheStats = nicheKey && mem.experiments_by_niche?.[nicheKey]
    ? keys.map((k) => mem.experiments_by_niche[nicheKey][k] || mem.experiments[k])
    : null;
  const stats = nicheStats || keys.map((k) => mem.experiments[k]);

  // Se alguma variante ainda tem < 10 envios, prioriza explorar para ter amostra mínima
  const underTested = stats.filter((s) => (s.sent || 0) < 10);
  if (underTested.length > 0) {
    const chosen = underTested[Math.floor(Math.random() * underTested.length)];
    return VARIANTS[chosen.id];
  }

  // 70% exploit (maior taxa de resposta positiva / total), 30% explore
  if (Math.random() < 0.7) {
    const sorted = [...stats].sort((a, b) => (b.replies_positive - a.replies_positive) || (b.reply_rate - a.reply_rate));
    return VARIANTS[sorted[0].id];
  }
  const randomKey = keys[Math.floor(Math.random() * keys.length)];
  return VARIANTS[randomKey];
}

/**
 * Enfileira leads no buffer sem duplicar nem sobrescrever registros já enviados/respondidos.
 */
function enqueueToBuffer(items = []) {
  const buf = loadBuffer();
  const byEmail = new Map(buf.map((b) => [String(b.email || '').toLowerCase(), b]));
  let added = 0;

  for (const item of items) {
    const email = String(item.email || '').toLowerCase().trim();
    if (!email) continue;
    if (byEmail.has(email)) continue;

    const record = {
      ...item,
      email,
      buffer_status: item.status || 'pending',
      buffered_at: new Date().toISOString()
    };
    buf.push(record);
    byEmail.set(email, record);
    added++;
  }

  saveBuffer(buf);
  return { total: buf.length, added };
}

/**
 * Registra envio na memória de longo prazo do cliente e atualiza métricas da variante.
 */
function recordOutboundSent({ email, company, website, linkedin, whatsapp, niche, variantId, sentBy, subject, body, messageId }) {
  const mem = loadMemory();
  const key = String(email || '').toLowerCase().trim();
  if (!key) return null;

  const existing = mem.clients[key] || {
    email: key,
    company: company || '',
    contact_name: null,
    website: website || '',
    linkedin: linkedin || null,
    whatsapp: whatsapp || '',
    niche: niche || '',
    stage: 'cold_sent',
    behavioral_profile: null,
    variant_id: variantId || 'V1_apresentacao_completa',
    sent_by: sentBy || null,
    history: [],
    created_at: new Date().toISOString()
  };

  existing.stage = existing.history.length === 0 ? 'cold_sent' : existing.stage;
  existing.variant_id = variantId || existing.variant_id;
  existing.sent_by = sentBy || existing.sent_by;
  existing.last_contact_at = new Date().toISOString();
  existing.history.push({
    direction: 'outbound',
    at: new Date().toISOString(),
    from: sentBy || null,
    subject: subject || '',
    body: body || '',
    message_id: messageId || null,
    variant_id: existing.variant_id
  });

  mem.clients[key] = existing;

  const exp = mem.experiments[existing.variant_id];
  if (exp) {
    exp.sent++;
    exp.reply_rate = exp.sent > 0 ? Number(((exp.replies_total / exp.sent) * 100).toFixed(2)) : 0;
  }

  const nicheKey = existing.niche ? String(existing.niche).toLowerCase().trim() : null;
  if (nicheKey) {
    mem.experiments_by_niche = mem.experiments_by_niche || {};
    mem.experiments_by_niche[nicheKey] = mem.experiments_by_niche[nicheKey] || {};
    const ne = mem.experiments_by_niche[nicheKey][existing.variant_id] || {
      id: existing.variant_id, sent: 0, replies_total: 0, replies_positive: 0, reply_rate: 0
    };
    ne.sent++;
    ne.reply_rate = ne.sent > 0 ? Number(((ne.replies_total / ne.sent) * 100).toFixed(2)) : 0;
    mem.experiments_by_niche[nicheKey][existing.variant_id] = ne;
  }

  saveMemory(mem);
  return existing;
}

/**
 * Registra resposta do cliente na memória de longo prazo, extrai nome de quem atendeu,
 * analisa perfil comportamental e retorna draft de resposta pronto + aprendizado atualizado.
 */
function recordInboundReply({ email, fromHeader, subject, replyText, receivedOnAccount, messageId }) {
  const mem = loadMemory();
  const key = String(email || '').toLowerCase().trim();
  const existing = mem.clients[key] || {
    email: key,
    company: '',
    contact_name: null,
    stage: 'replied',
    variant_id: 'V1_apresentacao_completa',
    history: [],
    created_at: new Date().toISOString()
  };

  const replyDraft = buildAdaptiveReplyDraft({
    replyText,
    fromHeader,
    clientMemory: existing
  });

  if (replyDraft.detectedName && !existing.contact_name) {
    existing.contact_name = replyDraft.detectedName;
  }

  existing.behavioral_profile = replyDraft.analysis.profile;
  existing.stage = replyDraft.analysis.stage;
  existing.last_reply_at = new Date().toISOString();
  existing.history.push({
    direction: 'inbound',
    at: new Date().toISOString(),
    from: fromHeader || key,
    to: receivedOnAccount || null,
    subject: subject || '',
    body: replyText || '',
    message_id: messageId || null,
    profile_detected: replyDraft.analysis.profile
  });

  mem.clients[key] = existing;

  const exp = mem.experiments[existing.variant_id];
  if (exp) {
    exp.replies_total++;
    if (replyDraft.analysis.stage === 'replied_positive') exp.replies_positive++;
    if (replyDraft.analysis.stage === 'replied_objection') exp.replies_objection++;
    exp.reply_rate = exp.sent > 0 ? Number(((exp.replies_total / exp.sent) * 100).toFixed(2)) : 0;
  }

  const nicheKey = existing.niche ? String(existing.niche).toLowerCase().trim() : null;
  if (nicheKey && mem.experiments_by_niche?.[nicheKey]?.[existing.variant_id]) {
    const ne = mem.experiments_by_niche[nicheKey][existing.variant_id];
    ne.replies_total++;
    if (replyDraft.analysis.stage === 'replied_positive') ne.replies_positive++;
    ne.reply_rate = ne.sent > 0 ? Number(((ne.replies_total / ne.sent) * 100).toFixed(2)) : 0;
  }

  saveMemory(mem);

  return {
    client: existing,
    detectedName: existing.contact_name,
    needsNameDiscovery: !existing.contact_name,
    analysis: replyDraft.analysis,
    suggestedReply: replyDraft.draftBody
  };
}

/**
 * Sincroniza histórico de data/outreach_queue.json para dentro do banco de memória e buffer.
 */
function syncFromOutreachQueue(queuePath = path.join(DATA_DIR, 'outreach_queue.json')) {
  const queue = loadJson(queuePath, []);
  const mem = loadMemory();
  let synced = 0;

  for (const item of queue) {
    const key = String(item.email || '').toLowerCase().trim();
    if (!key) continue;
    if (!mem.clients[key]) {
      mem.clients[key] = {
        email: key,
        company: item.company || '',
        contact_name: null,
        website: item.website || '',
        linkedin: item.linkedin || null,
        whatsapp: item.whatsapp || '',
        niche: item.niche || '',
        stage: item.status === 'bounced' ? 'bounced' : item.status === 'sent' ? 'cold_sent' : 'pending',
        behavioral_profile: null,
        variant_id: item.variant_id || 'V1_apresentacao_completa',
        sent_by: item.sent_by || null,
        history: item.status === 'sent' ? [{
          direction: 'outbound',
          at: item.sent_at || item.created_at || new Date().toISOString(),
          from: item.sent_by || null,
          subject: item.subject || '',
          body: item.body || '',
          message_id: item.message_id || null,
          variant_id: item.variant_id || 'V1_apresentacao_completa'
        }] : [],
        created_at: item.created_at || new Date().toISOString()
      };
      synced++;
    }
  }

  saveMemory(mem);
  const bufRes = enqueueToBuffer(queue);
  return { syncedClients: synced, bufferTotal: bufRes.total };
}

/**
 * Retorna leads elegíveis para follow-up por e-mail (D+3 = toque 2, D+7 = toque 3) sem resposta.
 */
function getDueFollowups(mem = loadMemory(), nowMs = Date.now()) {
  const due = [];
  for (const client of Object.values(mem.clients)) {
    if (client.stage !== 'cold_sent') continue;
    const outbound = (client.history || []).filter((h) => h.direction === 'outbound');
    if (outbound.length === 0 || outbound.length >= 3) continue;

    const lastOut = outbound[outbound.length - 1];
    const ageDays = (nowMs - new Date(lastOut.at).getTime()) / (1000 * 60 * 60 * 24);
    const step = outbound.length === 1 ? 2 : 3;
    const minDays = step === 2 ? 3 : 7;

    if (ageDays >= minDays) {
      due.push({ client, step, lastOutbound: lastOut, ageDays: Math.floor(ageDays) });
    }
  }
  return due;
}

/**
 * Gera follow-up curto na mesma thread (foco 100% em e-mail + descoberta do nome do decisor).
 */
function buildFollowupDraft(client, step = 2) {
  const company = client.company || 'vocês';
  const greeting = client.contact_name ? `Olá, ${client.contact_name.split(' ')[0]}!` : `Olá, equipe da ${company}!`;
  const askName = client.contact_name ? '' : ' Com quem falo por aí?';

  if (step === 2) {
    return {
      subject: `Re: ${client.history?.[0]?.subject || `Apresentação Trax Company — ${company}`}`,
      body: `${greeting} Passando só para subir esse e-mail caso tenha ficado na correria da semana.${askName}\n\nSe hoje vocês já estiverem com tráfego pago, edição de vídeo (behance.net/traxcompany), site ou automações/CRM resolvidos, sem problema algum — só me dá um "ok" para eu não insistir à toa.\n\nAbraço,\nNicolas Ackley | Trax Company`
    };
  }

  return {
    subject: `Re: ${client.history?.[0]?.subject || `Apresentação Trax Company — ${company}`}`,
    body: `${greeting} Último toque meu por aqui para não tomar o tempo de vocês.\n\nDeixo nosso portfólio (behance.net/traxcompany) caso surja demanda futura em tráfego pago, edição de vídeo, criação de sites, automações ou CRM próprio.${askName}\n\nSucesso por aí!\nNicolas Ackley | Trax Company`
  };
}

module.exports = {
  loadMemory,
  saveMemory,
  loadBuffer,
  saveBuffer,
  pickAdaptiveVariant,
  enqueueToBuffer,
  recordOutboundSent,
  recordInboundReply,
  getDueFollowups,
  buildFollowupDraft,
  syncFromOutreachQueue
};
