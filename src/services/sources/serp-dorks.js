/**
 * Segmented SERP & Dorks Discovery Engine
 * Generates and executes targeted search queries (Dorks) to find:
 * - Niche businesses in specific cities/regions
 * - Websites coupled with specific SaaS/CMS/E-commerce/Scheduling systems
 * - Social profiles (Instagram, LinkedIn) with public WhatsApp / Linktree / contact bios
 */
const axios = require('axios');
const cheerio = require('cheerio');
const { NICHE_PRESETS } = require('../lead-scorer');
const { pickUserAgent } = require('../deep-crawler');

const NOISE_DOMAINS = [
  'wikipedia.org', 'youtube.com', 'pinterest.com', 'tiktok.com/discover',
  'mercadolivre.com.br', 'amazon.com', 'amazon.com.br', 'magazineluiza.com.br',
  'americanas.com.br', 'olx.com.br', 'jusbrasil.com.br', 'gov.br', 'edu.br',
  'guiamais.com.br', 'apontador.com.br', 'tripadvisor.com', 'yelp.com/search',
  'reclameaqui.com.br', 'glassdoor.com', 'indeed.com', 'catho.com.br',
  'apple.com', 'play.google.com', 'support.google.com', 'microsoft.com'
];

const SYSTEM_FOOTPRINTS = {
  shopify: 'site:myshopify.com OR "Powered by Shopify"',
  nuvemshop: '"nuvemshop" OR "tiendanube"',
  lojaintegrada: '"lojaintegrada.com.br"',
  tray: '"tray.com.br"',
  vtex: '"vtex"',
  wordpress: 'inurl:wp-content',
  wix: '"wix.com" OR "Criado com Wix"',
  doctoralia: '"doctoralia.com.br"',
  feegow: '"feegow.com"',
  iclinic: '"iclinic.com.br"',
  trinks: '"trinks.com"',
  booksy: '"booksy.com"',
  calendly: '"calendly.com"',
  vistasoft: '"vistasoft.com.br" OR "vistahost"',
  jetimob: '"jetimob"',
  kenlo: '"kenlo.com.br" OR "ingaia"',
  anotaai: '"anota.ai" OR "pedido.anota.ai"',
  cardapioweb: '"cardapioweb.com"',
  goomer: '"goomer.app"',
  rdstation: '"rdstation"',
  hotmart: '"hotmart.com"',
  kiwify: '"kiwify.com.br"'
};

/**
 * Build segmented Dork queries based on niche, location, target systems, and channels.
 */
function buildSegmentedDorks(options = {}) {
  const {
    query = '',
    niche = null,
    location = '',
    targetSystem = null,
    channels = ['web'], // 'web', 'instagram', 'linkedin', 'subdomains'
    customDorks = []
  } = options;

  const preset = niche && NICHE_PRESETS[niche] ? NICHE_PRESETS[niche] : null;
  const searchTerm = (query || preset?.defaultSearchTerm || (!preset && niche ? String(niche) : '')).trim();
  const cityStr = (location || options.city || '').trim();
  const dorks = [];

  for (const raw of customDorks) {
    if (raw && String(raw).trim()) dorks.push(String(raw).trim());
  }

  // System-targeted footprint query (find sites using a specific system/platform)
  if (targetSystem) {
    const sysKey = String(targetSystem).toLowerCase().replace(/[^a-z0-9]/g, '');
    const footprint = SYSTEM_FOOTPRINTS[sysKey] || `"${targetSystem}"`;
    const parts = [footprint];
    if (searchTerm) parts.push(`"${searchTerm}"`);
    if (cityStr) parts.push(`"${cityStr}"`);
    dorks.push(parts.join(' '));
  }

  // Channel-specific dorks
  if (channels.includes('web') && searchTerm) {
    if (preset && preset.dorkQueries?.length > 0 && !targetSystem) {
      for (const tmpl of preset.dorkQueries.filter(t => !t.startsWith('site:'))) {
        dorks.push(
          tmpl
            .replace(/\{nicho\}/g, searchTerm)
            .replace(/\{cidade\}/g, cityStr)
            .replace(/\s+""/g, '')
            .trim()
        );
      }
    } else {
      const locClause = cityStr ? `"${cityStr}"` : '';
      dorks.push(`"${searchTerm}" ${locClause} ("contato" OR "whatsapp" OR "orçamento" OR "atendimento")`.replace(/\s+/g, ' ').trim());
    }
  }

  if (channels.includes('instagram') && searchTerm) {
    const locClause = cityStr ? `"${cityStr}"` : '';
    dorks.push(`site:instagram.com "${searchTerm}" ${locClause} ("wa.me" OR "linktr.ee" OR "whatsapp" OR "contato")`.replace(/\s+/g, ' ').trim());
  }

  if (channels.includes('linkedin') && searchTerm) {
    const locClause = cityStr ? `"${cityStr}"` : '';
    dorks.push(`site:linkedin.com/company "${searchTerm}" ${locClause}`.replace(/\s+/g, ' ').trim());
  }

  if (channels.includes('subdomains') && searchTerm) {
    const locClause = cityStr ? `"${cityStr}"` : '';
    dorks.push(`(inurl:sistema OR inurl:painel OR inurl:agenda OR inurl:portal) "${searchTerm}" ${locClause}`.replace(/\s+/g, ' ').trim());
  }

  return [...new Set(dorks.filter(Boolean))];
}

function decodeDuckDuckGoUrl(rawHref) {
  if (!rawHref) return null;
  try {
    if (rawHref.includes('uddg=')) {
      const full = rawHref.startsWith('//') ? 'https:' + rawHref : rawHref;
      const u = new URL(full, 'https://html.duckduckgo.com');
      const target = u.searchParams.get('uddg');
      if (target) return decodeURIComponent(target);
    }
    if (/^https?:\/\//i.test(rawHref)) return rawHref;
    return null;
  } catch (_) {
    return null;
  }
}

function decodeBingUrl(rawHref) {
  if (!rawHref) return null;
  try {
    if (rawHref.includes('bing.com/ck/a')) {
      const u = new URL(rawHref);
      const encoded = u.searchParams.get('u');
      if (encoded && encoded.startsWith('a1')) {
        const b64 = encoded.slice(2).replace(/-/g, '+').replace(/_/g, '/');
        const decoded = Buffer.from(b64, 'base64').toString('utf8');
        if (/^https?:\/\//i.test(decoded)) return decoded;
      }
    }
    if (/^https?:\/\//i.test(rawHref) && !rawHref.includes('bing.com/') && !rawHref.includes('microsoft.com/')) {
      return rawHref;
    }
    return null;
  } catch (_) {
    return null;
  }
}

async function searchDuckDuckGoHtml(dork, maxPerQuery = 15) {
  try {
    const res = await axios.get('https://html.duckduckgo.com/html/', {
      params: { q: dork, kl: 'br-pt' },
      timeout: 10000,
      headers: {
        'User-Agent': pickUserAgent(),
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8'
      },
      validateStatus: (s) => s < 500
    });

    if (res.status !== 200 || !res.data) return [];
    const $ = cheerio.load(res.data);
    const results = [];

    $('.result, .web-result').each((_, el) => {
      if (results.length >= maxPerQuery) return;
      const a = $(el).find('a.result__a').first();
      const title = (a.text() || '').trim();
      const rawHref = a.attr('href') || '';
      const url = decodeDuckDuckGoUrl(rawHref);
      const snippet = ($(el).find('.result__snippet').text() || '').trim();

      if (url && title) {
        results.push({ title, url, snippet, engine: 'duckduckgo' });
      }
    });

    return results;
  } catch (_) {
    return [];
  }
}

async function searchBingHtml(dork, maxPerQuery = 15) {
  try {
    const res = await axios.get('https://www.bing.com/search', {
      params: { q: dork, setlang: 'pt-br', count: Math.min(30, maxPerQuery + 5) },
      timeout: 10000,
      headers: {
        'User-Agent': pickUserAgent(),
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8'
      },
      validateStatus: (s) => s < 500
    });

    if (res.status !== 200 || !res.data) return [];
    const $ = cheerio.load(res.data);
    const results = [];

    $('li.b_algo').each((_, el) => {
      if (results.length >= maxPerQuery) return;
      const a = $(el).find('h2 a').first();
      const title = (a.text() || '').trim();
      const url = decodeBingUrl(a.attr('href') || '');
      const snippet = ($(el).find('.b_caption p').text() || '').trim();

      if (url && title) {
        results.push({ title, url, snippet, engine: 'bing' });
      }
    });

    return results;
  } catch (_) {
    return [];
  }
}

function cleanCompanyTitle(rawTitle = '') {
  return rawTitle
    .split(/\s+[-|–—•:]\s+/)[0]
    .replace(/\(@[^)]+\).*$/i, '')
    .replace(/•\s*Instagram.*$/i, '')
    .trim()
    .slice(0, 120);
}

function extractContactsFromSnippet(snippet = '') {
  const out = {};
  const emailMatch = snippet.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,8}/);
  if (emailMatch) out.email = emailMatch[0].toLowerCase();

  const waMatch = snippet.match(/wa\.me\/(\d{10,14})/i);
  if (waMatch) {
    out.whatsapp = waMatch[1];
    out.whatsapp_url = `https://wa.me/${waMatch[1]}`;
  }

  const brPhone = snippet.match(/(?:\+?55[\s.-]?)?\(?[1-9][0-9]\)?[\s.-]?(?:9\d{4}|\d{4})[\s.-]?\d{4}/);
  if (brPhone) out.phone = brPhone[0].trim();

  return out;
}

/**
 * Execute Segmented SERP Dork Discovery and return clean, deduplicated lead candidates.
 */
async function discoverFromSerpDorks(options = {}) {
  const {
    maxResults = 25,
    location = ''
  } = options;

  const dorks = buildSegmentedDorks(options);
  const seenKeys = new Set();
  const leads = [];
  const city = location ? location.split(',')[0].split('-')[0].trim() : null;

  for (const dork of dorks) {
    if (leads.length >= maxResults) break;

    let items = await searchDuckDuckGoHtml(dork, maxResults);
    if (items.length === 0) {
      items = await searchBingHtml(dork, maxResults);
    }

    for (const item of items) {
      if (leads.length >= maxResults) break;

      let parsedUrl;
      try {
        parsedUrl = new URL(item.url);
      } catch (_) {
        continue;
      }

      const host = parsedUrl.hostname.replace(/^www\./i, '').toLowerCase();
      if (NOISE_DOMAINS.some(nd => host === nd || host.endsWith('.' + nd) || item.url.toLowerCase().includes(nd))) {
        continue;
      }

      const isSocial = host.includes('instagram.com') || host.includes('linkedin.com') || host.includes('facebook.com');
      // Deduplicate by root domain for websites, or full pathname for social profiles
      const dedupKey = isSocial ? `${host}${parsedUrl.pathname.toLowerCase()}` : host;
      if (seenKeys.has(dedupKey)) continue;
      seenKeys.add(dedupKey);

      const snippetContacts = extractContactsFromSnippet(item.snippet);
      const companyName = cleanCompanyTitle(item.title) || host;

      const candidate = {
        name: companyName,
        company: companyName,
        website: isSocial ? null : `${parsedUrl.protocol}//${parsedUrl.host}`,
        landing_url: item.url,
        city,
        source: isSocial ? `serp_${host.split('.')[0]}` : 'serp_dorks',
        discovery_query: dork,
        notes: item.snippet ? item.snippet.slice(0, 280) : null,
        ...snippetContacts
      };

      if (host.includes('instagram.com')) candidate.instagram_url = item.url.split('?')[0];
      if (host.includes('linkedin.com')) candidate.linkedin_url = item.url.split('?')[0];
      if (host.includes('facebook.com')) candidate.facebook_url = item.url.split('?')[0];

      leads.push(candidate);
    }

    // Polite jitter between SERP dork queries
    if (dorks.length > 1 && leads.length < maxResults) {
      await new Promise(r => setTimeout(r, 650 + Math.floor(Math.random() * 450)));
    }
  }

  return {
    dorks_executed: dorks,
    leads
  };
}

module.exports = {
  SYSTEM_FOOTPRINTS,
  buildSegmentedDorks,
  discoverFromSerpDorks
};
