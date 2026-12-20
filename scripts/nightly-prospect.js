#!/usr/bin/env node
/**
 * Hunter 2-Stage Prospector — Pequenas e Médias Empresas (PMEs) + Foco em LinkedIn
 *
 * Fase 1 (Scraping Rápido): Descobre até 3.000 PMEs brasileiras com presença digital e LinkedIn
 *   (sem deep-crawl pesado), filtrando corporações gigantes e portais.
 * Fase 2 (Enriquecimento Cirúrgico): Deep-crawl + validação MX + copy "tocando na ferida"
 *   APENAS para o lote que será enviado (--send-batch=30), priorizando quem tem LinkedIn + site.
 *
 * Uso:
 *   node scripts/nightly-prospect.js --target=3000 --per-account=15 --send-batch=30
 *   node scripts/nightly-prospect.js --enrich-only --send-batch=30 --per-account=15
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const ExcelJS = require('exceljs');

const { discoverFromSerpDorks } = require('../src/services/sources/serp-dorks');
const { discoverFromGoogleMaps } = require('../src/services/sources/google-maps');
const { inspectWebsite, closeStealthBrowser, extractRootDomain } = require('../src/services/deep-crawler');
const { validateEmail } = require('../src/services/email-validator');
const { pickAdaptiveVariant, enqueueToBuffer, syncFromOutreachQueue } = require('../src/services/outreach-brain');

const DATA_DIR = path.join(__dirname, '..', 'data');
const POOL_FILE = path.join(DATA_DIR, 'leads_pool.json');
const LEADS_FILE = path.join(DATA_DIR, 'leads.json');
const ENRICH_FILE = path.join(DATA_DIR, 'enrichments.json');
const QUEUE_FILE = path.join(DATA_DIR, 'outreach_queue.json');
const CSV_FILE = path.join(__dirname, '..', 'exports', 'pmes_linkedin_outreach_br.csv');
const DESKTOP_XLSX = path.join(os.homedir(), 'Desktop', 'Prospeccao_PMEs_LinkedIn_BR.xlsx');
const LOG_FILE = path.join(DATA_DIR, 'nightly_prospect.log');

const SENDER_ACCOUNTS = ['ackleynicolas@gmail.com', 'skorch000@gmail.com'];

const BR_CITIES = [
  'São Paulo SP', 'Rio de Janeiro RJ', 'Belo Horizonte MG', 'Brasília DF',
  'Curitiba PR', 'Porto Alegre RS', 'Salvador BA', 'Fortaleza CE',
  'Recife PE', 'Goiânia GO', 'Campinas SP', 'Florianópolis SC',
  'Vitória ES', 'Ribeirão Preto SP', 'Sorocaba SP', 'São José dos Campos SP',
  'Joinville SC', 'Blumenau SC', 'Londrina PR', 'Maringá PR',
  'Uberlândia MG', 'Juiz de Fora MG', 'Niterói RJ', 'Santos SP',
  'Jundiaí SP', 'Piracicaba SP', 'Bauru SP', 'Barueri SP',
  'Caxias do Sul RS', 'Novo Hamburgo RS', 'Balneário Camboriú SC', 'Itajaí SC',
  'Manaus AM', 'Belém PA', 'Natal RN', 'João Pessoa PB',
  'Maceió AL', 'Aracaju SE', 'Campo Grande MS', 'Cuiabá MT',
  'Feira de Santana BA', 'Vila Velha ES', 'Indaiatuba SP', 'Franca SP',
  'São Bernardo do Campo SP', 'Santo André SP', 'Guarulhos SP', 'Osasco SP'
];

// Nichos de PMEs B2B/serviços com decisor acessível e alta chance de resposta
const SMB_NICHES = [
  { key: 'clinica_estetica', label: 'Clínica de Estética / Odonto', query: 'clínica odontológica estética' },
  { key: 'imobiliaria', label: 'Imobiliária', query: 'imobiliária' },
  { key: 'contabilidade', label: 'Contabilidade / BPO', query: 'escritório de contabilidade' },
  { key: 'energia_solar', label: 'Energia Solar', query: 'empresa de energia solar' },
  { key: 'agencia_pequena', label: 'Agência / Consultoria', query: 'agência de marketing digital' },
  { key: 'software_b2b', label: 'Software / SaaS PME', query: 'empresa de software gestão' },
  { key: 'engenharia_arquitetura', label: 'Arquitetura / Engenharia', query: 'escritório de arquitetura engenharia' },
  { key: 'escola_idiomas', label: 'Escola / Cursos', query: 'escola de idiomas cursos profissionalizantes' },
  { key: 'advocacia_empresarial', label: 'Advocacia Empresarial', query: 'escritório advocacia empresarial' },
  { key: 'consultoria_rh', label: 'Consultoria / RH', query: 'consultoria empresarial recursos humanos' }
];

// Corporações gigantes, bancos e portais que NÃO respondem cold email de PME
const ENTERPRISE_OR_NOISE = [
  'itau.com', 'bradesco.com', 'santander.com', 'bb.com.br', 'caixa.gov', 'sicredi',
  'nubank', 'mercadolivre', 'amazon.', 'magazineluiza', 'ambev', 'totvs', 'sap.com',
  'salesforce', 'hubspot', 'rdstation', 'gov.br', 'edu.br', 'jusbrasil', 'reclameaqui',
  'catho', 'indeed', 'glassdoor', 'infojobs', 'vagas.com', 'wikipedia', 'uol.com',
  'globo.com', 'terra.com', 'r7.com', 'estadao', 'folha', 'adesampa', 'sebrae',
  'unimed', 'hapvida', 'amildental', 'odontoempresa', 'ortobom', 'localiza'
];

const JUNK_CORPORATE_EMAIL_PREFIXES = ['sac@', 'ouvidoria@', 'imprensa@', 'rh@', 'vagas@', 'privacidade@', 'dpo@', 'juridico@'];

function parseArgs() {
  const args = process.argv.slice(2);
  const getVal = (prefix, fallback) => {
    const found = args.find((a) => a.startsWith(prefix));
    return found ? found.slice(prefix.length) : fallback;
  };
  const perAccount = Number(getVal('--per-account=', 15)) || 15;
  return {
    target: Number(getVal('--target=', 3000)) || 3000,
    perAccount,
    sendBatch: Number(getVal('--send-batch=', perAccount * SENDER_ACCOUNTS.length)) || (perAccount * SENDER_ACCOUNTS.length),
    concurrency: Number(getVal('--concurrency=', 6)) || 6,
    enrichOnly: args.includes('--enrich-only'),
    useMaps: !args.includes('--no-maps'),
    sleepMs: Number(getVal('--sleep-ms=', 700)) || 700
  };
}

function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  console.log(line);
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.appendFileSync(LOG_FILE, line + '\n', 'utf8');
  } catch (_) {}
}

function loadJson(file, fallback = []) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (_) {
    return fallback;
  }
}

function saveJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

function cleanCompanyName(rawTitle, domain) {
  let name = String(rawTitle || '').split(/[|\-–—:]/)[0].trim();
  if (!name || name.length < 3 || /^(home|início|contato|sobre)$/i.test(name)) {
    const base = (domain || '').replace(/^www\./, '').split('.')[0] || 'Empresa';
    name = base.charAt(0).toUpperCase() + base.slice(1);
  }
  return name.slice(0, 60);
}

function isNoiseOrEnterprise(urlOrText) {
  const blob = String(urlOrText || '').toLowerCase();
  return ENTERPRISE_OR_NOISE.some((term) => blob.includes(term));
}

function extractDomainFromNotes(notes) {
  const m = String(notes || '').match(/https?:\/\/([a-z0-9.-]+\.[a-z]{2,})/i)
    || String(notes || '').match(/\b([a-z0-9-]+\.(?:com\.br|com|net\.br|org\.br|io|co))\b/i);
  if (!m) return null;
  const host = m[1].toLowerCase();
  if (host.includes('linkedin.com') || host.includes('instagram.com') || host.includes('facebook.com')) return null;
  return `https://${host}`;
}

function buildSmbCopy(company, crawl, nicheLabel) {
  const variant = pickAdaptiveVariant(undefined, nicheLabel);
  const built = variant.build({ company, niche: nicheLabel });
  return {
    variantId: variant.id,
    gapsSummary: `${variant.name} (${variant.technique})`,
    subject: built.subject,
    body: built.body
  };
}

function assignAccountsForQueue(queue, perAccount) {
  const counts = { [SENDER_ACCOUNTS[0]]: 0, [SENDER_ACCOUNTS[1]]: 0 };
  let idx = 0;

  return queue.map((item) => {
    if (item.status === 'sent') return item;

    const acc = SENDER_ACCOUNTS[idx % SENDER_ACCOUNTS.length];
    idx++;

    let batchDay = 'Reserva Enriquecida';
    if (counts[acc] < perAccount) {
      counts[acc]++;
      batchDay = 'Lote de Envio (Seguro)';
    }

    return {
      ...item,
      assigned_account: acc,
      send_batch: batchDay
    };
  });
}

async function exportDesktopExcel(queue, pool, perAccount) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Hunter API - Nicolas Ackley';
  wb.created = new Date();

  const headerStyle = {
    font: { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 },
    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } },
    alignment: { vertical: 'middle', horizontal: 'left', wrapText: true }
  };

  const pending = queue.filter((q) => q.status === 'pending');
  const acc1Ready = pending.filter((q) => q.assigned_account === SENDER_ACCOUNTS[0] && q.send_batch === 'Lote de Envio (Seguro)');
  const acc2Ready = pending.filter((q) => q.assigned_account === SENDER_ACCOUNTS[1] && q.send_batch === 'Lote de Envio (Seguro)');
  const poolPending = pool.filter((p) => !p.enriched);
  const poolWithLinkedIn = pool.filter((p) => Boolean(p.linkedin_url)).length;

  const wsSummary = wb.addWorksheet('Resumo & Cadencia');
  wsSummary.columns = [
    { header: 'Métrica / Etapa', key: 'metric', width: 46 },
    { header: 'Valor', key: 'value', width: 55 }
  ];
  wsSummary.getRow(1).eachCell((c) => Object.assign(c, headerStyle));
  [
    { metric: 'Última atualização', value: new Date().toLocaleString('pt-BR') },
    { metric: 'Fase 1 - Total de PMEs no Pool Bruto', value: pool.length },
    { metric: 'Fase 1 - PMEs com LinkedIn já mapeado no Pool', value: poolWithLinkedIn },
    { metric: 'Fase 1 - Aguardando enriquecimento sob demanda', value: poolPending.length },
    { metric: 'Fase 2 - Prontos & Enriquecidos na fila de envio', value: pending.length },
    { metric: `Lote seguro pronto - ${SENDER_ACCOUNTS[0]}`, value: `${acc1Ready.length} / ${perAccount} máx.` },
    { metric: `Lote seguro pronto - ${SENDER_ACCOUNTS[1]}`, value: `${acc2Ready.length} / ${perAccount} máx.` },
    { metric: 'Comando para disparar e-mails', value: `node scripts/send-outreach.js --send --per-account=${perAccount}` },
    { metric: 'Comando para enriquecer próximo lote de 30 PMEs', value: `node scripts/nightly-prospect.js --enrich-only --send-batch=30 --per-account=${perAccount}` }
  ].forEach((r) => wsSummary.addRow(r));

  const addLeadSheet = (sheetName, rows) => {
    const ws = wb.addWorksheet(sheetName);
    ws.columns = [
      { header: 'Conta Remetente', key: 'assigned_account', width: 24 },
      { header: 'PME / Empresa', key: 'company', width: 26 },
      { header: 'LinkedIn (Empresa/Decisor)', key: 'linkedin', width: 38 },
      { header: 'E-mail Validado', key: 'email', width: 32 },
      { header: 'Score MX', key: 'email_score', width: 10 },
      { header: 'WhatsApp', key: 'whatsapp', width: 18 },
      { header: 'Site', key: 'website', width: 28 },
      { header: 'Segmento', key: 'niche', width: 24 },
      { header: 'Ferida / Falha Detectada', key: 'opportunities', width: 45 },
      { header: 'Assunto do E-mail', key: 'subject', width: 42 },
      { header: 'Corpo do E-mail', key: 'body', width: 65 },
      { header: 'Status', key: 'status', width: 12 }
    ];
    ws.getRow(1).height = 24;
    ws.getRow(1).eachCell((c) => Object.assign(c, headerStyle));
    rows.forEach((r) => {
      const row = ws.addRow({
        assigned_account: r.assigned_account || '',
        company: r.company || '',
        linkedin: r.linkedin || 'Não encontrado',
        email: r.email || '',
        email_score: r.email_score || 95,
        whatsapp: r.whatsapp || '',
        website: r.website || '',
        niche: r.niche || '',
        opportunities: r.opportunities || '',
        subject: r.subject || '',
        body: r.body || '',
        status: r.status || 'pending'
      });
      row.alignment = { vertical: 'top', wrapText: true };
    });
    ws.views = [{ state: 'frozen', ySplit: 1 }];
  };

  addLeadSheet('Fila - ackleynicolas', acc1Ready);
  addLeadSheet('Fila - skorch000', acc2Ready);

  const wsPool = wb.addWorksheet('Pool Bruto (PMEs + LinkedIn)');
  wsPool.columns = [
    { header: 'PME / Empresa', key: 'company', width: 30 },
    { header: 'LinkedIn', key: 'linkedin_url', width: 42 },
    { header: 'Site', key: 'website', width: 34 },
    { header: 'Segmento', key: 'niche_label', width: 26 },
    { header: 'Cidade', key: 'city', width: 22 },
    { header: 'Telefone / Snippet', key: 'phone', width: 20 },
    { header: 'Enriquecido?', key: 'enriched', width: 14 }
  ];
  wsPool.getRow(1).eachCell((c) => Object.assign(c, headerStyle));
  pool.forEach((p) => {
    wsPool.addRow({
      company: p.company || '',
      linkedin_url: p.linkedin_url || '',
      website: p.website || '',
      niche_label: p.niche_label || '',
      city: p.city || '',
      phone: p.phone || '',
      enriched: p.enriched ? 'Sim' : 'Aguardando'
    });
  });
  wsPool.views = [{ state: 'frozen', ySplit: 1 }];

  await wb.xlsx.writeFile(DESKTOP_XLSX);
}

function saveCsvMirror(queue) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const headers = ['id', 'assigned_account', 'send_batch', 'company', 'linkedin', 'email', 'email_score', 'whatsapp', 'website', 'niche', 'opportunities', 'subject', 'body', 'status'];
  const rows = [headers.join(',')];
  for (const r of queue) rows.push(headers.map((h) => esc(r[h])).join(','));
  fs.mkdirSync(path.dirname(CSV_FILE), { recursive: true });
  fs.writeFileSync(CSV_FILE, '\ufeff' + rows.join('\n'), 'utf8');
}

async function runPool(items, concurrency, worker) {
  const results = [];
  let idx = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (idx < items.length) {
      const current = items[idx++];
      const res = await worker(current);
      if (res) results.push(res);
    }
  });
  await Promise.all(runners);
  return results;
}

async function phase1FastScrape(opts, pool, seenKeys) {
  log(`📡 [FASE 1 - SCRAPING PMEs + LINKEDIN] Meta: ${opts.target} | Atual: ${pool.length}`);
  if (pool.length >= opts.target) return pool;

  const tasks = [];
  for (const niche of SMB_NICHES) {
    for (const city of BR_CITIES) {
      // 1) Busca direta no LinkedIn Companies + menção a site/contato
      tasks.push({
        city,
        niche,
        mode: 'serp_linkedin',
        query: `site:linkedin.com/company "${niche.query}" "${city}"`
      });
      // 2) Busca Web de PMEs que tenham presença LinkedIn/contato
      tasks.push({
        city,
        niche,
        mode: 'serp_web',
        query: `"${niche.query}" "${city}" "linkedin.com/company"`
      });
      if (opts.useMaps) {
        tasks.push({
          city,
          niche,
          mode: 'maps',
          query: niche.query
        });
      }
    }
  }

  let queriesRun = 0;
  let sinceExcel = 0;

  for (const task of tasks) {
    if (pool.length >= opts.target) break;
    queriesRun++;

    let candidates = [];
    try {
      if (task.mode === 'maps') {
        candidates = await discoverFromGoogleMaps({
          query: task.query,
          location: task.city,
          maxResults: 35,
          expandZones: true
        });
      } else {
        const res = await discoverFromSerpDorks({
          customDorks: [task.query],
          channels: ['web'],
          maxResults: 25,
          location: task.city
        });
        candidates = res.leads || [];
      }
    } catch (err) {
      log(`⚠️ Erro busca (${task.mode}) "${task.query}": ${err.message}`);
      continue;
    }

    let addedHere = 0;
    for (const cand of candidates) {
      if (pool.length >= opts.target) break;

      const rawUrl = cand.linkedin_url || cand.website || cand.landing_url || '';
      if (!rawUrl || isNoiseOrEnterprise(rawUrl) || isNoiseOrEnterprise(cand.company)) continue;

      const inferredSite = cand.website || extractDomainFromNotes(cand.notes);
      const domain = inferredSite ? extractRootDomain(inferredSite) : null;
      const liKey = cand.linkedin_url ? cand.linkedin_url.toLowerCase().replace(/\/+$/, '') : null;
      const dedupKey = domain || liKey || `${(cand.company || '').toLowerCase()}|${task.city.toLowerCase()}`;

      if (!dedupKey || seenKeys.has(dedupKey)) continue;
      seenKeys.add(dedupKey);

      pool.push({
        company: cleanCompanyName(cand.company || cand.name, domain),
        website: inferredSite || null,
        domain: domain || null,
        linkedin_url: cand.linkedin_url || null,
        niche_key: task.niche.key,
        niche_label: task.niche.label,
        city: task.city,
        source: cand.source || task.mode,
        phone: cand.phone || '',
        emails: cand.emails || [],
        notes: cand.notes || '',
        enriched: false,
        discovered_at: new Date().toISOString()
      });
      addedHere++;
      sinceExcel++;
    }

    if (addedHere > 0) {
      saveJson(POOL_FILE, pool);
      log(`  📥 [${queriesRun}] +${addedHere} PMEs (${task.niche.label} | ${task.city} | ${task.mode}) -> Pool: ${pool.length}/${opts.target}`);
    }

    if (sinceExcel >= 50) {
      const queue = loadJson(QUEUE_FILE, []);
      await exportDesktopExcel(queue, pool, opts.perAccount);
      sinceExcel = 0;
    }

    await new Promise((r) => setTimeout(r, opts.sleepMs));
  }

  saveJson(POOL_FILE, pool);
  return pool;
}

async function phase2EnrichSendBatch(opts, pool, leads, enrichments, queue, seenEmails) {
  const currentPending = queue.filter((q) => q.status === 'pending').length;
  const needed = Math.max(0, opts.sendBatch - currentPending);
  log(`🔬 [FASE 2 - ENRIQUECIMENTO PMEs + LINKEDIN] Prontos: ${currentPending} | Alvo: ${opts.sendBatch} | Faltam: ${needed}`);

  if (needed === 0) return { leads, enrichments, queue };

  // Prioriza PMEs que já têm site + LinkedIn mapeado
  const unenriched = pool
    .filter((p) => !p.enriched && p.website)
    .sort((a, b) => (b.linkedin_url ? 1 : 0) - (a.linkedin_url ? 1 : 0));

  let added = 0;
  const chunkSize = opts.concurrency * 2;

  for (let i = 0; i < unenriched.length && added < needed; i += chunkSize) {
    const slice = unenriched.slice(i, i + chunkSize);

    const results = await runPool(slice, opts.concurrency, async (cand) => {
      cand.enriched = true;
      let crawl;
      try {
        crawl = await Promise.race([
          inspectWebsite(cand.website, { niche: cand.niche_key || 'b2b', maxSubpages: 2 }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('crawl_timeout')), 12000))
        ]);
      } catch (_) {
        return null;
      }

      if (isNoiseOrEnterprise(crawl.page_title) || isNoiseOrEnterprise(crawl.website)) return null;

      // Registra LinkedIn quando encontrado (priorizado na fila sem descartar PMEs válidas com MX)
      const linkedin = crawl.social_links?.linkedin || cand.linkedin_url || null;

      const rawEmails = [
        ...(crawl.contacts?.emails || []),
        ...(cand.emails || []),
        ...(crawl.email_found ? [crawl.email_found] : []),
        ...(crawl.contacts?.primary_email ? [crawl.contacts.primary_email] : [])
      ].filter(Boolean);

      const uniqueEmails = [...new Set(rawEmails.map((e) => String(e).toLowerCase().trim()))]
        .filter((em) => !JUNK_CORPORATE_EMAIL_PREFIXES.some((p) => em.startsWith(p)));

      if (uniqueEmails.length === 0) return null;

      let chosenEmail = null;
      let chosenValidation = null;
      for (const em of uniqueEmails) {
        if (seenEmails.has(em)) continue;
        const val = await Promise.race([
          validateEmail(em, { checkSmtp: true, checkCatchAll: true, smtpTimeout: 6500 }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('smtp_timeout')), 12000))
        ]).catch(() => ({ valid: false, deliverability: 'unknown' }));
        if (val.valid) {
          // Prefer confirmed deliverable over catch_all_risky/unknown if multiple emails exist
          if (!chosenEmail || val.deliverability === 'deliverable') {
            chosenEmail = em;
            chosenValidation = val;
          }
          if (val.deliverability === 'deliverable') break;
        }
      }

      if (!chosenEmail) return null;
      seenEmails.add(chosenEmail);

      crawl.social_links = { ...(crawl.social_links || {}), linkedin };
      const company = cleanCompanyName(crawl.title || cand.company, cand.domain);
      const copy = buildSmbCopy(company, crawl, cand.niche_label);
      const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

      const newLead = {
        id,
        company,
        email: chosenEmail,
        email_score: chosenValidation.score || 90,
        whatsapp: crawl.whatsapp || cand.phone || '',
        cnpj: crawl.cnpj || '',
        website: crawl.website,
        instagram: crawl.social_links?.instagram || null,
        linkedin,
        city: cand.city,
        niche: cand.niche_label || 'PME',
        lead_score: crawl.lead_score || 70,
        outreach_priority: crawl.outreach_priority || 'high',
        tech_stack: (crawl.tech_stack || []).join(', '),
        variant_id: copy.variantId || 'V1_apresentacao_completa',
        opportunities: copy.gapsSummary,
        subject: copy.subject,
        body: copy.body,
        status: 'pending',
        sent_by: null,
        sent_at: null,
        created_at: new Date().toISOString()
      };

      return { newLead, enrichment: { id, website: crawl.website, ...crawl } };
    });

    for (const item of results) {
      if (added >= needed) break;
      leads.push(item.newLead);
      enrichments.push(item.enrichment);
      queue.push(item.newLead);
      added++;
      log(`  ✅ [Enriquecido ${currentPending + added}/${opts.sendBatch}] ${item.newLead.company} <${item.newLead.email}> | LI: ${item.newLead.linkedin}`);
    }

    saveJson(POOL_FILE, pool);
    queue = assignAccountsForQueue(queue, opts.perAccount);
    saveJson(LEADS_FILE, leads);
    saveJson(ENRICH_FILE, enrichments);
    saveJson(QUEUE_FILE, queue);
    saveCsvMirror(queue);
  }

  return { leads, enrichments, queue };
}

async function main() {
  const opts = parseArgs();
  let pool = loadJson(POOL_FILE, []);
  let leads = loadJson(LEADS_FILE, []);
  let enrichments = loadJson(ENRICH_FILE, []);
  let queue = loadJson(QUEUE_FILE, []);

  const seenEmails = new Set(queue.map((q) => String(q.email || '').toLowerCase()));
  const seenKeys = new Set([
    ...pool.map((p) => p.domain || (p.linkedin_url ? p.linkedin_url.toLowerCase().replace(/\/+$/, '') : null)).filter(Boolean),
    ...queue.map((q) => extractRootDomain(q.website)).filter(Boolean)
  ]);

  if (!opts.enrichOnly) {
    pool = await phase1FastScrape(opts, pool, seenKeys);
  }

  const enrichedState = await phase2EnrichSendBatch(opts, pool, leads, enrichments, queue, seenEmails);
  queue = assignAccountsForQueue(enrichedState.queue, opts.perAccount);
  saveJson(QUEUE_FILE, queue);
  enqueueToBuffer(queue);
  syncFromOutreachQueue(QUEUE_FILE);
  saveCsvMirror(queue);
  await exportDesktopExcel(queue, pool, opts.perAccount);
  await closeStealthBrowser().catch(() => {});

  log(`🏁 Concluído! Pool Bruto: ${pool.length} | Fila Pronta: ${queue.filter((q) => q.status === 'pending').length} | Planilha: ${DESKTOP_XLSX}`);
  process.exit(0);
}

main().catch(async (err) => {
  log(`💥 Erro fatal: ${err.stack || err.message}`);
  await closeStealthBrowser().catch(() => {});
  process.exit(1);
});
