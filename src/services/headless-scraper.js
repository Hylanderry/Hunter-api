/**
 * Headless Scraper Service - Upgraded v2.5 Wrapper
 * Mantém 100% de retrocompatibilidade com v2.0 enquanto utiliza o novo motor:
 * - Hybrid Deep Crawler (axios + cheerio + stealth Puppeteer)
 * - 95+ assinaturas de sistemas/tecnologias + WhatsApp/CNPJ/Subdomínios
 * - Extração dinâmica de cidade/região (sem hardcode fixo em Miami)
 */
const { validateEmail } = require('./email-validator');
const storage = require('./storage');
const { inspectWebsite, getStealthBrowser, closeStealthBrowser } = require('./deep-crawler');
const { discoverFromGoogleMaps, inferCityFromQueryOrLocation } = require('./sources/google-maps');
const { enrichCnpj } = require('./sources/cnpj-enricher');

async function getBrowser() {
  return getStealthBrowser();
}

async function closeBrowser() {
  return closeStealthBrowser();
}

// === DEDUP ENGINE ===
function buildDedupKeys(data) {
  const keys = new Set();
  if (data.email) keys.add(`email:${data.email.toLowerCase().trim()}`);
  if (data.cnpj) {
    const cnpjDigits = String(data.cnpj).replace(/\D/g, '');
    if (cnpjDigits.length === 14) keys.add(`cnpj:${cnpjDigits}`);
  }
  if (data.phone) {
    const digits = data.phone.replace(/\D/g, '');
    if (digits.length >= 10) keys.add(`phone:${digits.slice(-10)}`);
  }
  if (data.whatsapp) {
    const digits = String(data.whatsapp).replace(/\D/g, '');
    if (digits.length >= 10) keys.add(`phone:${digits.slice(-10)}`);
  }
  if (data.company && data.city) {
    const comp = String(data.company).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\b(ltda|me|epp|eireli|s\/a|sa|inc|llc)\b/g, '').replace(/[^a-z0-9]/g, '');
    const city = String(data.city).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (comp && city) keys.add(`cc:${comp}_${city}`);
  }
  if (data.website) {
    const web = String(data.website).toLowerCase().trim().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[?#]/)[0].replace(/\/+$/, '');
    if (web) keys.add(`web:${web}`);
  }
  return keys;
}

function isDuplicate(leadData) {
  const existingLeads = storage.getAllLeads();
  const newKeys = buildDedupKeys(leadData);

  for (const existing of existingLeads) {
    const existingKeys = buildDedupKeys(existing);
    for (const key of newKeys) {
      if (existingKeys.has(key)) return true;
    }
  }
  return false;
}

// === GOOGLE MAPS SCRAPER ===
async function scrapeGoogleMaps(query, maxResults = 20, options = {}) {
  return discoverFromGoogleMaps({
    query,
    maxResults,
    location: options.location || '',
    zones: options.zones || [],
    language: options.language || 'pt-BR',
    proxyUrl: options.proxyUrl || null
  });
}

// === WEBSITE ENRICHMENT SCRAPER (HYBRID DEEP INSPECTOR) ===
async function enrichWebsite(url, options = {}) {
  if (!url) return {};
  return inspectWebsite(url, options);
}

// === FULL PIPELINE: SCRAPE + DEDUP + DEEP ENRICH + STORE ===
async function runScrapePipeline(options = {}) {
  const {
    query = 'Clínica Odontológica São Paulo',
    location = '',
    niche = null,
    maxResults = 20,
    enrichWebsites = true,
    validateEmails = true,
    checkSubdomains = false,
    autoStore = true
  } = options;

  const report = {
    query,
    started_at: new Date().toISOString(),
    scraped: 0,
    duplicates_filtered: 0,
    created: 0,
    enriched: 0,
    emails_validated: 0,
    errors: [],
    leads: []
  };

  try {
    const scraped = await scrapeGoogleMaps(query, maxResults, { location });
    report.scraped = scraped.length;
    const inferredCity = inferCityFromQueryOrLocation(query, location);

    for (const item of scraped) {
      if (isDuplicate(item)) {
        report.duplicates_filtered++;
        continue;
      }

      let leadData = {
        name: item.name,
        company: item.name,
        category: item.category || null,
        city: item.city || inferredCity || null,
        phone: item.phone || null,
        source: 'google_maps_headless',
        rating: item.rating,
        reviews: item.reviews,
        address: item.address,
        maps_url: item.maps_url || null
      };

      if (enrichWebsites && item.website) {
        try {
          const webEnrichment = await enrichWebsite(item.website, { niche, checkSubdomains });
          leadData = {
            ...leadData,
            ...webEnrichment,
            email: webEnrichment.email_found || leadData.email || null,
            phone: leadData.phone || webEnrichment.phone_found || null,
            website: item.website
          };
          report.enriched++;

          if (webEnrichment.cnpj) {
            const cnpjInfo = await enrichCnpj(webEnrichment.cnpj);
            if (cnpjInfo.valid && !cnpjInfo.lookup_failed) {
              leadData.company_legal_name = cnpjInfo.razao_social;
              leadData.company_size = cnpjInfo.porte;
              leadData.decision_makers = cnpjInfo.socios;
              leadData.city = leadData.city || cnpjInfo.municipio;
            }
          }

          if (validateEmails && webEnrichment.email_found) {
            const validation = await validateEmail(webEnrichment.email_found, { checkSmtp: false });
            leadData.email_validation = validation;
            report.emails_validated++;
          }
        } catch (err) {
          report.errors.push(`Enrichment failed for ${item.name}: ${err.message}`);
        }
      }

      if (autoStore) {
        try {
          const stored = storage.addLead(leadData);
          if (stored && !stored._duplicate) {
            report.created++;
            report.leads.push(stored);

            if (leadData.email_found || leadData.instagram_url || leadData.tech_stack || leadData.whatsapp) {
              storage.addEnrichment({
                lead_id: stored.id,
                ...leadData,
                enrichment_source: 'headless_scraper',
                confidence_score: 0.9
              });
            }
          } else {
            report.duplicates_filtered++;
          }
        } catch (err) {
          report.errors.push(`Storage failed for ${item.name}: ${err.message}`);
        }
      }
    }

    report.finished_at = new Date().toISOString();
    storage.logActivity('scraper', 'pipeline_completed', {
      query,
      scraped: report.scraped,
      created: report.created,
      duplicates: report.duplicates_filtered,
      enriched: report.enriched
    });

    return report;
  } catch (err) {
    report.errors.push(`Pipeline error: ${err.message}`);
    report.finished_at = new Date().toISOString();
    return report;
  }
}

module.exports = {
  scrapeGoogleMaps,
  enrichWebsite,
  runScrapePipeline,
  closeBrowser,
  getBrowser,
  isDuplicate,
  buildDedupKeys
};
