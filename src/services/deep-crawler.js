/**
 * Hybrid Deep Website Crawler & System Inspector
 * - Fast HTTP mode (axios + cheerio) with automatic escalation to Stealth Headless Puppeteer for SPAs
 * - Multi-page crawl (Home + /contato, /sobre, /servicos, /privacidade, etc.)
 * - Extracts & validates: Emails (ranked), WhatsApp, BR & Intl Phones, CNPJ (Mod-11 checksum), Socials
 * - Discovers coupled systems via Subdomains (DNS + Certificate Transparency)
 */
const axios = require('axios');
const https = require('https');
const dns = require('dns').promises;
const cheerio = require('cheerio');
const puppeteer = require('puppeteer');
const { detectTechnologies } = require('./tech-detector');
const { evaluateLead, NICHE_PRESETS } = require('./lead-scorer');

const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:132.0) Gecko/20100101 Firefox/132.0'
];

const PRIORITY_PAGE_PATTERNS = [
  /\/(contato|fale-conosco|faleconosco|contact|atendimento|suporte)(\/|$|\?)/i,
  /\/(sobre|quem-somos|quemsomos|institucional|about|a-empresa|equipe|time)(\/|$|\?)/i,
  /\/(servicos|solucoes|especialidades|tratamentos|planos|produtos|services)(\/|$|\?)/i,
  /\/(privacidade|politica-de-privacidade|termos|lgpd|privacy)(\/|$|\?)/i
];

const SYSTEM_SUBDOMAIN_PREFIXES = [
  'app', 'sistema', 'painel', 'portal', 'cliente', 'clientes',
  'agenda', 'agendamento', 'loja', 'checkout', 'erp', 'api', 'membros', 'cursos'
];

const JUNK_EMAIL_DOMAINS = [
  'example.com', 'domain.com', 'seudominio.com', 'email.com', 'yoursite.com',
  'empresa.com.br', 'empresa.com', 'seusite.com', 'seusite.com.br', 'dominio.com', 'dominio.com.br',
  'sentry.io', 'sentry-next.wixpress.com', 'wixpress.com', 'googleapis.com',
  'w3.org', 'schema.org', 'wordpress.org', 'gravatar.com', 'cloudflare.com'
];

const JUNK_EMAIL_PREFIXES = [
  'noreply', 'no-reply', 'donotreply', 'voce@', 'seu@', 'nome@', 'email@', 'teste@', 'test@', 'exemplo@',
  'vagas.', 'vagas@', 'trabalheconosco', 'curriculo', 'recrutamento'
];

function decodeCfEmail(hex) {
  try {
    const clean = String(hex || '').trim();
    if (clean.length < 4 || clean.length % 2 !== 0) return null;
    const key = parseInt(clean.slice(0, 2), 16);
    let out = '';
    for (let i = 2; i < clean.length; i += 2) {
      out += String.fromCharCode(parseInt(clean.slice(i, i + 2), 16) ^ key);
    }
    return out.includes('@') ? out.toLowerCase().trim() : null;
  } catch (_) {
    return null;
  }
}

function hasProfilePath(resolvedUrl) {
  try {
    const u = new URL(resolvedUrl);
    const slug = u.pathname.replace(/\/+/g, '/').replace(/^\/|\/$/g, '');
    return slug.length >= 2 && !['login', 'signup', 'sharer', 'share', 'intent'].includes(slug.toLowerCase());
  } catch (_) {
    return false;
  }
}

let sharedBrowser = null;
let activeProxyUrl = null;

function pickUserAgent() {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

function normalizeUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  let cleaned = rawUrl.trim();
  if (!cleaned) return null;
  if (!/^https?:\/\//i.test(cleaned)) {
    cleaned = 'https://' + cleaned;
  }
  try {
    const u = new URL(cleaned);
    if (!['http:', 'https:'].includes(u.protocol)) return null;
    return u.toString();
  } catch (_) {
    return null;
  }
}

function extractRootDomain(rawUrl) {
  try {
    const u = new URL(normalizeUrl(rawUrl));
    return u.hostname.replace(/^www\./i, '').toLowerCase();
  } catch (_) {
    return null;
  }
}

// === SHARED STEALTH PUPPETEER INSTANCE ===
const fs = require('fs');
const path = require('path');

function resolveBrowserExecutable() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH && fs.existsSync(process.env.PUPPETEER_EXECUTABLE_PATH)) {
    return process.env.PUPPETEER_EXECUTABLE_PATH;
  }
  try {
    const bundled = typeof puppeteer.executablePath === 'function' ? puppeteer.executablePath() : null;
    if (bundled && fs.existsSync(bundled)) return bundled;
  } catch (_) {}

  const staticCandidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe') : '',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);

  for (const p of staticCandidates) {
    if (fs.existsSync(p)) return p;
  }

  // Windows EdgeCore versioned folder fallback
  const edgeCoreBase = 'C:\\Program Files (x86)\\Microsoft\\EdgeCore';
  try {
    if (fs.existsSync(edgeCoreBase)) {
      const dirs = fs.readdirSync(edgeCoreBase).sort().reverse();
      for (const d of dirs) {
        const exe = path.join(edgeCoreBase, d, 'msedge.exe');
        if (fs.existsSync(exe)) return exe;
      }
    }
  } catch (_) {}

  return null;
}

async function getStealthBrowser(proxyUrl = null) {
  if (sharedBrowser && sharedBrowser.connected && activeProxyUrl === proxyUrl) {
    return sharedBrowser;
  }
  if (sharedBrowser) {
    await sharedBrowser.close().catch(() => {});
    sharedBrowser = null;
  }

  const args = [
    '--headless=new',
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--disable-blink-features=AutomationControlled',
    '--disable-extensions',
    '--disable-background-networking',
    '--no-first-run',
    '--window-size=1920,1080'
  ];

  if (proxyUrl) {
    args.push(`--proxy-server=${proxyUrl}`);
  }

  const detectedExec = resolveBrowserExecutable();
  activeProxyUrl = proxyUrl;
  sharedBrowser = await puppeteer.launch({
    headless: 'new',
    ...(detectedExec ? { executablePath: detectedExec } : {}),
    args,
    timeout: 30000
  });

  return sharedBrowser;
}

async function closeStealthBrowser() {
  if (sharedBrowser) {
    await sharedBrowser.close().catch(() => {});
    sharedBrowser = null;
    activeProxyUrl = null;
  }
}

async function applyStealthPageConfig(page, { blockMedia = true, locale = 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7' } = {}) {
  const ua = pickUserAgent();
  await page.setUserAgent(ua);
  await page.setExtraHTTPHeaders({ 'Accept-Language': locale });
  await page.setViewport({ width: 1440 + Math.floor(Math.random() * 120), height: 900 });

  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
    Object.defineProperty(navigator, 'languages', { get: () => ['pt-BR', 'pt', 'en-US', 'en'] });
    Object.defineProperty(navigator, 'plugins', { get: () => [1, 2, 3, 4] });
    window.chrome = window.chrome || { runtime: {} };
  });

  if (blockMedia) {
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      const type = req.resourceType();
      if (['image', 'media', 'font'].includes(type)) {
        req.abort().catch(() => {});
      } else {
        req.continue().catch(() => {});
      }
    });
  }
}

// === VALIDATE BRAZILIAN CNPJ (OFFICIAL MOD-11 CHECKSUM) ===
function isValidCnpj(raw) {
  const cnpj = String(raw || '').replace(/\D/g, '');
  if (cnpj.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(cnpj)) return false;

  const calcDigit = (base, weights) => {
    let sum = 0;
    for (let i = 0; i < weights.length; i++) {
      sum += Number(base[i]) * weights[i];
    }
    const rem = sum % 11;
    return rem < 2 ? 0 : 11 - rem;
  };

  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

  const d1 = calcDigit(cnpj.slice(0, 12), w1);
  if (d1 !== Number(cnpj[12])) return false;

  const d2 = calcDigit(cnpj.slice(0, 13), w2);
  return d2 === Number(cnpj[13]);
}

function formatCnpj(raw) {
  const d = String(raw || '').replace(/\D/g, '');
  if (d.length !== 14) return raw;
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}

// === EXTRACT CONTACTS, WHATSAPP, SOCIALS & CNPJ FROM HTML ===
function extractPageSignals(html, pageUrl, rootDomain) {
  const $ = cheerio.load(html || '');
  const signals = {
    emails: [],
    phones: [],
    whatsapps: [],
    cnpjs: [],
    socials: {},
    internalLinks: [],
    title: ($('title').first().text() || '').trim().slice(0, 220),
    metaDescription: ($('meta[name="description"]').attr('content') || $('meta[property="og:description"]').attr('content') || '').trim().slice(0, 350),
    textExcerpt: ''
  };

  // De-obfuscate common email patterns in visible text
  const rawHtml = html || '';
  const bodyText = ($('body').text() || '').replace(/\s+/g, ' ').trim();
  signals.textExcerpt = bodyText.slice(0, 1500);

  const combinedText = `${rawHtml}\n${bodyText.replace(/\s*\[\s*at\s*\]\s*/gi, '@').replace(/\s*\(\s*at\s*\)\s*/gi, '@')}`;

  // 1. Emails (mailto + Cloudflare email protection + regex)
  const rawEmails = new Set();
  $('a[href^="mailto:"]').each((_, el) => {
    const href = ($(el).attr('href') || '').replace(/^mailto:/i, '').split('?')[0].trim();
    if (href) rawEmails.add(href.toLowerCase());
  });

  $('[data-cfemail]').each((_, el) => {
    const dec = decodeCfEmail($(el).attr('data-cfemail'));
    if (dec) rawEmails.add(dec);
  });
  $('a[href*="/cdn-cgi/l/email-protection#"]').each((_, el) => {
    const hex = ($(el).attr('href') || '').split('#')[1];
    const dec = decodeCfEmail(hex);
    if (dec) rawEmails.add(dec);
  });

  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,10}/g;
  for (const match of combinedText.match(emailRegex) || []) {
    rawEmails.add(match.toLowerCase().trim());
  }

  for (const email of rawEmails) {
    if (email.length < 6 || email.length > 90) continue;
    if (/\.(png|jpg|jpeg|gif|svg|webp|css|js|woff|woff2|ttf|ico|gov\.br|edu\.br)$/i.test(email)) continue;
    if (JUNK_EMAIL_PREFIXES.some(p => email.startsWith(p) || email.includes('noreply'))) continue;
    if (JUNK_EMAIL_DOMAINS.some(d => email.endsWith('@' + d) || email.includes('@' + d))) continue;
    signals.emails.push(email);
  }

  // 2. Links: WhatsApp, Tel, Socials, Internal pages
  $('a[href]').each((_, el) => {
    const rawHref = ($(el).attr('href') || '').trim();
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('javascript:')) return;

    const lower = rawHref.toLowerCase();

    // WhatsApp links
    if (lower.includes('wa.me/') || lower.includes('whatsapp.com/send') || lower.includes('whatsapp://send')) {
      let digits = '';
      const phoneParam = rawHref.match(/[?&]phone=(\d{8,15})/i);
      const waMeMatch = rawHref.match(/wa\.me\/(\d{8,15})/i);
      if (phoneParam) digits = phoneParam[1];
      else if (waMeMatch) digits = waMeMatch[1];

      signals.whatsapps.push({
        number: digits || null,
        url: digits ? `https://wa.me/${digits}` : rawHref.split('&text=')[0]
      });
      return;
    }

    // Tel links
    if (lower.startsWith('tel:')) {
      const telClean = rawHref.replace(/^tel:/i, '').replace(/[^\d+() -]/g, '').trim();
      const digits = telClean.replace(/\D/g, '');
      if (digits.length >= 10 && digits.length <= 15) {
        signals.phones.push(telClean);
      }
      return;
    }

    // Resolve absolute URL
    let resolved = null;
    try {
      resolved = new URL(rawHref, pageUrl).toString();
    } catch (_) {
      return;
    }
    const resLower = resolved.toLowerCase();

    // Social & Business Directory profiles (require non-empty profile path)
    if (resLower.includes('instagram.com/') && !resLower.includes('/p/') && !resLower.includes('/reel/') && hasProfilePath(resolved)) {
      signals.socials.instagram_url = signals.socials.instagram_url || resolved.split('?')[0];
    } else if (resLower.includes('facebook.com/') && !resLower.includes('/sharer') && !resLower.includes('/share') && hasProfilePath(resolved)) {
      signals.socials.facebook_url = signals.socials.facebook_url || resolved.split('?')[0];
    } else if ((resLower.includes('linkedin.com/company/') || resLower.includes('linkedin.com/in/')) && hasProfilePath(resolved)) {
      signals.socials.linkedin_url = signals.socials.linkedin_url || resolved.split('?')[0];
    } else if (resLower.includes('tiktok.com/@') && hasProfilePath(resolved)) {
      signals.socials.tiktok_url = signals.socials.tiktok_url || resolved.split('?')[0];
    } else if (resLower.includes('youtube.com/') && hasProfilePath(resolved)) {
      signals.socials.youtube_url = signals.socials.youtube_url || resolved.split('?')[0];
    } else if ((resLower.includes('twitter.com/') || resLower.includes('x.com/')) && !resLower.includes('/intent/') && hasProfilePath(resolved)) {
      signals.socials.twitter_url = signals.socials.twitter_url || resolved.split('?')[0];
    } else if (resLower.includes('reclameaqui.com.br/empresa/')) {
      signals.socials.reclameaqui_url = signals.socials.reclameaqui_url || resolved.split('?')[0];
    } else if (resLower.includes('doctoralia.com.br/')) {
      signals.socials.doctoralia_url = signals.socials.doctoralia_url || resolved.split('?')[0];
    } else if (resLower.includes('ifood.com.br/delivery/')) {
      signals.socials.ifood_url = signals.socials.ifood_url || resolved.split('?')[0];
    } else if (resLower.includes('yelp.com/biz/')) {
      signals.socials.yelp_url = signals.socials.yelp_url || resolved.split('?')[0];
    } else if (resLower.includes('threads.net/@') && hasProfilePath(resolved)) {
      signals.socials.threads_url = signals.socials.threads_url || resolved.split('?')[0];
    } else if (resLower.includes('pinterest.com/') && !resLower.includes('/pin/') && hasProfilePath(resolved)) {
      signals.socials.pinterest_url = signals.socials.pinterest_url || resolved.split('?')[0];
    } else if ((resLower.includes('linktr.ee/') || resLower.includes('bio.link/')) && hasProfilePath(resolved)) {
      signals.socials.link_bio_url = signals.socials.link_bio_url || resolved.split('?')[0];
    } else if (rootDomain) {
      // Check if internal priority page
      try {
        const u = new URL(resolved);
        const host = u.hostname.replace(/^www\./i, '').toLowerCase();
        if (host === rootDomain && PRIORITY_PAGE_PATTERNS.some(rx => rx.test(u.pathname))) {
          u.hash = '';
          signals.internalLinks.push(u.toString());
        }
      } catch (_) {}
    }
  });

  // 3. Phone Regex (BR + US/Intl) in visible text (require explicit phone punctuation to avoid raw numeric IDs)
  const brPhoneRegex = /(?:\+?55[\s.-]?)?(?:\([1-9][0-9]\)|[1-9][0-9][\s.-])[\s.-]?(?:9\d{4}|\d{4})[\s.-]\d{4}/g;
  const tollFreeRegex = /\b0800[\s.-]\d{3}[\s.-]\d{4}\b/g;
  const usPhoneRegex = /(?:\+1[\s.-]?)?\([2-9]\d{2}\)[\s.-]?\d{3}[\s.-]\d{4}/g;

  for (const rx of [brPhoneRegex, tollFreeRegex, usPhoneRegex]) {
    for (const m of bodyText.match(rx) || []) {
      const cleaned = m.trim();
      const digits = cleaned.replace(/\D/g, '');
      if (digits.length >= 10 && digits.length <= 13 && !isValidCnpj(digits)) {
        signals.phones.push(cleaned);
      }
    }
  }

  // 4. Brazilian CNPJ Extraction + Mod-11 Checksum Verification
  const formattedCnpjRegex = /\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g;
  for (const m of combinedText.match(formattedCnpjRegex) || []) {
    if (isValidCnpj(m)) signals.cnpjs.push(formatCnpj(m));
  }

  // Also check unformatted 14-digit CNPJ near the word "CNPJ"
  const contextualCnpjRegex = /cnpj[\s:nº.-]*([0-9./-]{14,18})/gi;
  let cm;
  while ((cm = contextualCnpjRegex.exec(bodyText)) !== null) {
    if (isValidCnpj(cm[1])) signals.cnpjs.push(formatCnpj(cm[1]));
  }

  return signals;
}

// === FAST HTTP FETCH (AXIOS) ===
async function fetchHtmlFast(url, timeoutMs = 10000) {
  const start = Date.now();
  let sslValid = true;

  const agent = new https.Agent({
    rejectUnauthorized: false
  });

  try {
    const res = await axios.get(url, {
      timeout: timeoutMs,
      maxRedirects: 5,
      httpsAgent: agent,
      responseType: 'text',
      headers: {
        'User-Agent': pickUserAgent(),
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7'
      },
      validateStatus: (status) => status < 500
    });

    // Check TLS authorization if HTTPS
    if (res.request?.res?.socket && typeof res.request.res.socket.authorized === 'boolean') {
      sslValid = res.request.res.socket.authorized;
    }

    const finalUrl = res.request?.res?.responseUrl || url;
    return {
      ok: res.status >= 200 && res.status < 400,
      status: res.status,
      html: typeof res.data === 'string' ? res.data : '',
      headers: res.headers || {},
      finalUrl,
      sslValid,
      responseTimeMs: Date.now() - start,
      mode: 'http_fast'
    };
  } catch (err) {
    return {
      ok: false,
      status: err.response?.status || 0,
      html: '',
      headers: err.response?.headers || {},
      finalUrl: url,
      sslValid: false,
      responseTimeMs: Date.now() - start,
      error: err.message,
      mode: 'http_fast'
    };
  }
}

// === STEALTH BROWSER FETCH (PUPPETEER FALLBACK FOR SPAs / JS SITES + NETWORK PIXEL CAPTURE) ===
async function fetchHtmlBrowser(url, { timeoutMs = 18000, proxyUrl = null } = {}) {
  const start = Date.now();
  const browser = await getStealthBrowser(proxyUrl);
  const page = await browser.newPage();
  const networkTrackers = new Set();

  try {
    await applyStealthPageConfig(page, { blockMedia: true });
    page.on('request', (req) => {
      const reqUrl = (req.url() || '').toLowerCase();
      if (reqUrl.includes('connect.facebook.net') || reqUrl.includes('facebook.com/tr')) networkTrackers.add('Meta Pixel (Facebook Ads)');
      if (reqUrl.includes('googletagmanager.com/gtm.js')) networkTrackers.add('Google Tag Manager');
      if (reqUrl.includes('google-analytics.com/g/collect') || reqUrl.includes('googletagmanager.com/gtag/js')) networkTrackers.add('Google Analytics 4');
      if (reqUrl.includes('googleadservices.com/pagead/conversion') || reqUrl.includes('googleads.g.doubleclick.net')) networkTrackers.add('Google Ads Conversion');
      if (reqUrl.includes('analytics.tiktok.com')) networkTrackers.add('TikTok Pixel');
      if (reqUrl.includes('clarity.ms/tag/')) networkTrackers.add('Microsoft Clarity');
      if (reqUrl.includes('static.hotjar.com')) networkTrackers.add('Hotjar');
      if (reqUrl.includes('snap.licdn.com/li.lms-analytics')) networkTrackers.add('LinkedIn Insight Tag');
    });

    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    // Brief settle for SPA hydration & GTM tag firing
    await new Promise(r => setTimeout(r, 1400));

    const html = await page.content();
    const finalUrl = page.url();
    const headers = response ? response.headers() : {};
    const status = response ? response.status() : 200;
    const secDetails = response ? response.securityDetails() : null;
    const sslValid = finalUrl.startsWith('https://') ? Boolean(secDetails || true) : false;

    return {
      ok: status >= 200 && status < 400,
      status,
      html,
      headers,
      finalUrl,
      sslValid,
      networkTrackers: [...networkTrackers],
      responseTimeMs: Date.now() - start,
      mode: 'headless_stealth'
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      html: '',
      headers: {},
      finalUrl: url,
      sslValid: false,
      networkTrackers: [...networkTrackers],
      responseTimeMs: Date.now() - start,
      error: err.message,
      mode: 'headless_stealth'
    };
  } finally {
    await page.close().catch(() => {});
  }
}

// === SUBDOMAIN & COUPLED SYSTEM DISCOVERY ===
async function discoverSubdomains(domain, { timeoutMs = 4500 } = {}) {
  if (!domain || domain.split('.').length < 2) return [];
  const cleanDomain = domain.replace(/^www\./i, '').toLowerCase();
  const found = new Set();

  // 1. Fast DNS probe on common system subdomains (app., sistema., painel., agenda., loja., etc.)
  const dnsChecks = SYSTEM_SUBDOMAIN_PREFIXES.map(async (prefix) => {
    const candidate = `${prefix}.${cleanDomain}`;
    try {
      const records = await Promise.race([
        dns.resolve4(candidate),
        new Promise((_, rej) => setTimeout(() => rej(new Error('dns_timeout')), 1800))
      ]);
      if (records && records.length > 0) {
        found.add(candidate);
      }
    } catch (_) {}
  });

  // 2. Certificate Transparency lookup (crt.sh) with short timeout
  const crtCheck = (async () => {
    try {
      const res = await axios.get(`https://crt.sh/?q=%25.${encodeURIComponent(cleanDomain)}&output=json`, {
        timeout: timeoutMs,
        headers: { 'User-Agent': pickUserAgent() }
      });
      if (Array.isArray(res.data)) {
        for (const entry of res.data.slice(0, 60)) {
          const names = String(entry.name_value || '').split('\n');
          for (const n of names) {
            const sub = n.trim().toLowerCase().replace(/^\*\./, '');
            if (sub && sub.endsWith(`.${cleanDomain}`) && sub !== `www.${cleanDomain}`) {
              found.add(sub);
            }
          }
        }
      }
    } catch (_) {
      // crt.sh can rate-limit or timeout; DNS probes still succeed independently
    }
  })();

  await Promise.allSettled([...dnsChecks, crtCheck]);
  return [...found].slice(0, 25);
}

// === RANK EMAILS BY CORPORATE RELEVANCE ===
function rankEmails(emails, rootDomain) {
  const unique = [...new Set(emails)];
  return unique.sort((a, b) => {
    const aDomainMatch = rootDomain && a.endsWith('@' + rootDomain) ? 1 : 0;
    const bDomainMatch = rootDomain && b.endsWith('@' + rootDomain) ? 1 : 0;
    if (aDomainMatch !== bDomainMatch) return bDomainMatch - aDomainMatch;

    const priorityPrefixes = ['contato@', 'comercial@', 'atendimento@', 'sac@', 'info@', 'vendas@', 'adm@'];
    const aPref = priorityPrefixes.some(p => a.startsWith(p)) ? 1 : 0;
    const bPref = priorityPrefixes.some(p => b.startsWith(p)) ? 1 : 0;
    return bPref - aPref;
  });
}

// === FULL DEEP WEBSITE INSPECTION ===
async function inspectWebsite(rawUrl, options = {}) {
  const {
    maxPages = 4,
    forceBrowser = false,
    allowBrowserFallback = true,
    checkSubdomains = false,
    niche = null,
    keywords = [],
    proxyUrl = null,
    timeoutMs = 12000
  } = options;

  const normalized = normalizeUrl(rawUrl);
  if (!normalized) {
    return { success: false, enrichment_error: 'Invalid URL' };
  }

  // Step 1: Fetch Home Page (HTTP fast first, escalate to Puppeteer if needed)
  let homeResp = forceBrowser
    ? await fetchHtmlBrowser(normalized, { timeoutMs: timeoutMs + 6000, proxyUrl })
    : await fetchHtmlFast(normalized, timeoutMs);

  let homeTech = detectTechnologies({
    html: homeResp.html,
    headers: homeResp.headers,
    url: homeResp.finalUrl || normalized,
    responseTimeMs: homeResp.responseTimeMs,
    sslValid: homeResp.sslValid
  });

  if (
    !forceBrowser &&
    allowBrowserFallback &&
    (!homeResp.ok || homeTech.health.is_spa_shell || [403, 429, 503].includes(homeResp.status))
  ) {
    const browserResp = await fetchHtmlBrowser(normalized, { timeoutMs: timeoutMs + 6000, proxyUrl });
    if (browserResp.html && browserResp.html.length >= (homeResp.html || '').length) {
      homeResp = browserResp;
      homeTech = detectTechnologies({
        html: homeResp.html,
        headers: homeResp.headers,
        url: homeResp.finalUrl || normalized,
        responseTimeMs: homeResp.responseTimeMs,
        sslValid: homeResp.sslValid
      });
    }
  }

  if (!homeResp.html) {
    return {
      success: false,
      website: normalized,
      crawl_mode: homeResp.mode,
      enrichment_error: homeResp.error || `HTTP ${homeResp.status}`
    };
  }

  const rootDomain = extractRootDomain(homeResp.finalUrl || normalized);
  const homeSignals = extractPageSignals(homeResp.html, homeResp.finalUrl || normalized, rootDomain);

  // Step 2: Crawl Internal Priority Pages (/contato, /sobre, /servicos, /privacidade)
  const crawledPages = [homeResp.finalUrl || normalized];
  const candidateSubpages = [...new Set(homeSignals.internalLinks)]
    .filter(u => u !== (homeResp.finalUrl || normalized))
    .slice(0, Math.max(0, maxPages - 1));

  const subpageResults = await Promise.all(
    candidateSubpages.map(subUrl => fetchHtmlFast(subUrl, Math.min(8000, timeoutMs)))
  );

  const allEmails = [...homeSignals.emails];
  const allPhones = [...homeSignals.phones];
  const allWhatsapps = [...homeSignals.whatsapps];
  const allCnpjs = [...homeSignals.cnpjs];
  const mergedSocials = { ...homeSignals.socials };
  const mergedTechSet = new Set(homeTech.tech_stack);
  const mergedTechByCat = JSON.parse(JSON.stringify(homeTech.tech_by_category));
  const mergedSystems = new Set(homeTech.systems_detected);
  let combinedTextExcerpt = homeSignals.textExcerpt;

  for (const sub of subpageResults) {
    if (!sub.ok || !sub.html) continue;
    crawledPages.push(sub.finalUrl);
    const sig = extractPageSignals(sub.html, sub.finalUrl, rootDomain);
    allEmails.push(...sig.emails);
    allPhones.push(...sig.phones);
    allWhatsapps.push(...sig.whatsapps);
    allCnpjs.push(...sig.cnpjs);
    Object.assign(mergedSocials, { ...sig.socials, ...mergedSocials });
    if (combinedTextExcerpt.length < 3000) {
      combinedTextExcerpt += ' ' + sig.textExcerpt.slice(0, 600);
    }

    const subTech = detectTechnologies({
      html: sub.html,
      headers: sub.headers,
      url: sub.finalUrl,
      sslValid: sub.sslValid
    });
    subTech.tech_stack.forEach(t => mergedTechSet.add(t));
    subTech.systems_detected.forEach(s => mergedSystems.add(s));
    for (const [cat, list] of Object.entries(subTech.tech_by_category)) {
      if (!mergedTechByCat[cat]) mergedTechByCat[cat] = [];
      for (const item of list) {
        if (!mergedTechByCat[cat].includes(item)) mergedTechByCat[cat].push(item);
      }
    }
  }

  // Also pull contacts from JSON-LD structured data if present
  for (const entity of homeTech.structured_data) {
    if (entity.email) allEmails.push(String(entity.email).replace(/^mailto:/i, '').toLowerCase());
    if (entity.telephone) allPhones.push(String(entity.telephone));
  }

  // Step 3: Optional Subdomain Discovery
  const subdomains = checkSubdomains && rootDomain && !homeTech.health.is_link_aggregator
    ? await discoverSubdomains(rootDomain)
    : [];

  // Step 3.5: Merge runtime network trackers (if Puppeteer ran) & inspect GTM containers
  if (Array.isArray(homeResp.networkTrackers) && homeResp.networkTrackers.length > 0) {
    if (!mergedTechByCat.analytics_ads) mergedTechByCat.analytics_ads = [];
    for (const nt of homeResp.networkTrackers) {
      mergedTechSet.add(nt);
      if (!mergedTechByCat.analytics_ads.includes(nt)) mergedTechByCat.analytics_ads.push(nt);
    }
  }

  // Explicit HTTPS probe if URL entered as http:// so we don't report false no_ssl
  if (!homeTech.health.has_ssl && (homeResp.finalUrl || normalized).startsWith('http://')) {
    try {
      const httpsProbeUrl = (homeResp.finalUrl || normalized).replace(/^http:\/\//i, 'https://');
      const probe = await axios.head(httpsProbeUrl, {
        timeout: 3500,
        maxRedirects: 3,
        validateStatus: (s) => s >= 200 && s < 400
      });
      if (probe.status >= 200 && probe.status < 400) {
        homeTech.health.has_ssl = true;
        homeTech.health.ssl_valid = true;
      }
    } catch (_) {}
  }

  // Inspect GTM containers if GTM is installed (catches pixels/tags loaded dynamically inside GTM)
  const trackingAudit = homeTech.tracking_audit || {
    gtm_ids: [], ga4_ids: [], google_ads_ids: [], meta_pixel_ids: [],
    uses_gtm: false, uses_server_side_gtm: false, has_cmp_consent_banner: false,
    has_meta_domain_verification: false
  };
  if (trackingAudit.gtm_ids && trackingAudit.gtm_ids.length > 0) {
    try {
      const gtmResults = await Promise.all(
        trackingAudit.gtm_ids.slice(0, 2).map(id => fetchHtmlFast(`https://www.googletagmanager.com/gtm.js?id=${id}`, 3500))
      );
      for (const gtmResp of gtmResults) {
        if (!gtmResp?.ok || !gtmResp.html) continue;
        const gtmTech = detectTechnologies({ html: gtmResp.html });
        for (const t of gtmTech.tech_stack || []) mergedTechSet.add(t);
        for (const [cat, list] of Object.entries(gtmTech.tech_by_category || {})) {
          if (!mergedTechByCat[cat]) mergedTechByCat[cat] = [];
          for (const item of list) {
            if (!mergedTechByCat[cat].includes(item)) mergedTechByCat[cat].push(item);
          }
        }
        const gtmAudit = gtmTech.tracking_audit || {};
        trackingAudit.ga4_ids = [...new Set([...trackingAudit.ga4_ids, ...(gtmAudit.ga4_ids || [])])];
        trackingAudit.google_ads_ids = [...new Set([...trackingAudit.google_ads_ids, ...(gtmAudit.google_ads_ids || [])])];
        trackingAudit.meta_pixel_ids = [...new Set([...trackingAudit.meta_pixel_ids, ...(gtmAudit.meta_pixel_ids || [])])];
        trackingAudit.inspected_gtm = true;
      }
    } catch (_) {}
  }

  // Deduplicate & rank contacts
  const rankedEmails = rankEmails(allEmails, rootDomain);
  const uniquePhones = [...new Set(allPhones.map(p => p.trim()))].slice(0, 8);
  const uniqueCnpjs = [...new Set(allCnpjs)];
  const primaryWhatsappObj = allWhatsapps.find(w => w.number) || allWhatsapps[0] || null;

  // Detect offered services dynamically across all niche keywords + custom keywords
  const corpusLower = `${homeSignals.title} ${homeSignals.metaDescription} ${combinedTextExcerpt}`.toLowerCase();
  const matchedServices = new Set();
  const targetKeywords = [
    ...keywords,
    ...(niche && NICHE_PRESETS[niche] ? NICHE_PRESETS[niche].keywords : []),
    ...Object.values(NICHE_PRESETS).flatMap(p => p.keywords.slice(0, 6))
  ];
  for (const kw of targetKeywords) {
    if (kw && corpusLower.includes(String(kw).toLowerCase())) {
      matchedServices.add(kw);
    }
  }

  const inspectionResult = {
    success: true,
    website: homeResp.finalUrl || normalized,
    root_domain: rootDomain,
    crawl_mode: homeResp.mode,
    crawled_pages: crawledPages,
    page_title: homeSignals.title,
    meta_description: homeSignals.metaDescription,
    text_excerpt: combinedTextExcerpt.slice(0, 1200),

    // Backward-compatible flat fields (for existing storage / export-engine / headless-scraper)
    email_found: rankedEmails[0] || null,
    phone_found: primaryWhatsappObj?.number || uniquePhones[0] || null,
    whatsapp: primaryWhatsappObj?.number || null,
    whatsapp_url: primaryWhatsappObj?.url || null,
    cnpj: uniqueCnpjs[0] || null,
    ...mergedSocials,

    // Rich multi-contact object
    contacts: {
      primary_email: rankedEmails[0] || null,
      emails: rankedEmails.slice(0, 10),
      primary_phone: uniquePhones[0] || primaryWhatsappObj?.number || null,
      phones: uniquePhones,
      whatsapp: primaryWhatsappObj?.number || null,
      whatsapp_url: primaryWhatsappObj?.url || null,
      cnpj: uniqueCnpjs[0] || null,
      all_cnpjs: uniqueCnpjs
    },
    social_links: mergedSocials,
    social_platforms: Object.keys(mergedSocials).filter((k) => Boolean(mergedSocials[k])),

    // Tech, Systems, Subdomains & Health
    tech_stack: [...mergedTechSet],
    tech_by_category: mergedTechByCat,
    systems_detected: [...mergedSystems],
    tracking_audit: trackingAudit,
    subdomains,
    structured_data: homeTech.structured_data,
    has_ssl: homeTech.health.has_ssl,
    health: homeTech.health,
    services_offered: [...matchedServices].slice(0, 15)
  };

  // Step 4: Score & Evaluate Lead Opportunities
  const evaluation = evaluateLead({ website: inspectionResult.website }, inspectionResult, { niche, keywords });

  return {
    ...inspectionResult,
    ...evaluation,
    analysis: {
      digital_maturity_score: evaluation.digital_maturity_score,
      lead_score: evaluation.lead_score,
      outreach_priority: evaluation.outreach_priority,
      opportunity_tags: evaluation.opportunity_tags,
      opportunities: evaluation.opportunities,
      pain_hypothesis: evaluation.pain_hypothesis
    }
  };
}

module.exports = {
  inspectWebsite,
  discoverSubdomains,
  isValidCnpj,
  formatCnpj,
  normalizeUrl,
  extractRootDomain,
  getStealthBrowser,
  closeStealthBrowser,
  applyStealthPageConfig,
  pickUserAgent
};
