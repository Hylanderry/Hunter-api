/**
 * Headless Scraper Service - Puppeteer interno
 * Roda 100% headless, sem abrir abas visíveis no PC
 * Dedup integrado via storage service
 */
const puppeteer = require('puppeteer');
const { validateEmail } = require('./email-validator');
const storage = require('./storage');

// Configuração do browser headless
const BROWSER_ARGS = [
  '--headless=new',
  '--no-sandbox',
  '--disable-setuid-sandbox',
  '--disable-dev-shm-usage',
  '--disable-gpu',
  '--disable-extensions',
  '--disable-background-networking',
  '--disable-default-apps',
  '--disable-sync',
  '--disable-translate',
  '--metrics-recording-only',
  '--no-first-run',
  '--safebrowsing-disable-auto-update',
  '--window-size=1920,1080'
];

let browserInstance = null;

async function getBrowser() {
  if (browserInstance && browserInstance.connected) {
    return browserInstance;
  }
  browserInstance = await puppeteer.launch({
    headless: 'new',
    args: BROWSER_ARGS,
    timeout: 30000
  });
  return browserInstance;
}

async function closeBrowser() {
  if (browserInstance) {
    await browserInstance.close();
    browserInstance = null;
  }
}

// === DEDUP ENGINE ===
function buildDedupKeys(data) {
  const keys = new Set();
  if (data.email) keys.add(`email:${data.email.toLowerCase().trim()}`);
  if (data.phone) {
    const digits = data.phone.replace(/\D/g, '');
    if (digits.length >= 10) keys.add(`phone:${digits.slice(-10)}`);
  }
  if (data.company && data.city) {
    keys.add(`cc:${data.company.toLowerCase().replace(/[^a-z0-9]/g, '')}_${data.city.toLowerCase().replace(/[^a-z0-9]/g, '')}`);
  }
  if (data.website) {
    keys.add(`web:${data.website.toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '')}`);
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
async function scrapeGoogleMaps(query, maxResults = 20) {
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');
    await page.setViewport({ width: 1920, height: 1080 });

    const searchUrl = `https://www.google.com/maps/search/${encodeURIComponent(query)}`;
    await page.goto(searchUrl, { waitUntil: 'networkidle2', timeout: 30000 });

    // Aguardar resultados carregarem
    await page.waitForSelector('div.Nv2PK, div.THOPZb, a.hfpxzc', { timeout: 10000 }).catch(() => null);

    // Scroll para carregar mais resultados
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() => {
        const scrollable = document.querySelector('div[role="feed"]') || document.documentElement;
        scrollable.scrollTop += 800;
      });
      await new Promise(r => setTimeout(r, 1500));
    }

    // Extrair dados dos resultados
    const results = await page.evaluate((max) => {
      const items = [];
      const cards = document.querySelectorAll('div.Nv2PK, div.THOPZb, a.hfpxzc');

      cards.forEach((card, index) => {
        if (index >= max) return;

        const nameEl = card.querySelector('div.fontHeadlineSmall, span.OSrXXb, div.qBF1Pd');
        const addressEl = card.querySelector('div.W4Efsd, span.OdZJbb, div.rllt__wrapped');
        const phoneEl = card.querySelector('span.ZazGxb, div.lqhpac');
        const ratingEl = card.querySelector('span.MW4Dtb, div.F7nice');
        const reviewsEl = card.querySelector('span.RDApEe, div.Y0A0hc');
        const websiteEl = card.querySelector('a.yYlJEf, a.csTYVe');

        const name = nameEl ? nameEl.textContent.trim() : '';
        const address = addressEl ? addressEl.textContent.trim() : '';
        const phone = phoneEl ? phoneEl.textContent.trim() : '';
        const rating = ratingEl ? parseFloat(ratingEl.textContent) : null;
        const reviews = reviewsEl ? parseInt(reviewsEl.textContent.replace(/\D/g, '')) : null;
        const website = websiteEl ? websiteEl.href : '';

        if (name && name.length > 2 && !name.includes('Google') && !name.includes('Maps')) {
          items.push({ name, address, phone, rating, reviews, website });
        }
      });

      return items;
    }, maxResults);

    return results;
  } catch (err) {
    console.error(`Scraping error for "${query}":`, err.message);
    return [];
  } finally {
    await page.close();
  }
}

// === WEBSITE ENRICHMENT SCRAPER ===
async function enrichWebsite(url) {
  if (!url || !url.startsWith('http')) return {};

  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36');
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });

    const enrichment = await page.evaluate(() => {
      const result = {};
      const html = document.documentElement.innerHTML;

      // Emails
      const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
      const emails = [...new Set((html.match(emailRegex) || []))];
      const validEmails = emails.filter(e =>
        !e.includes('example.com') && !e.includes('noreply') &&
        !e.endsWith('.png') && !e.endsWith('.jpg') && e.length > 5
      );
      if (validEmails.length > 0) result.email_found = validEmails[0];

      // Phones
      const phoneRegex = /(\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4})/g;
      const phones = [...new Set((html.match(phoneRegex) || []).map(p => p.trim()))];
      if (phones.length > 0) result.phone_found = phones[0];

      // Social links
      const links = Array.from(document.querySelectorAll('a[href]'));
      for (const link of links) {
        const href = (link.href || '').toLowerCase();
        if (href.includes('instagram.com/') && !href.includes('/p/')) result.instagram_url = link.href.split('?')[0];
        if (href.includes('facebook.com/') && !href.includes('/share')) result.facebook_url = link.href.split('?')[0];
        if (href.includes('linkedin.com/')) result.linkedin_url = link.href.split('?')[0];
        if (href.includes('twitter.com/') || href.includes('x.com/')) result.twitter_url = link.href.split('?')[0];
        if (href.includes('youtube.com/')) result.youtube_url = link.href.split('?')[0];
        if (href.includes('yelp.com/biz/')) result.yelp_url = link.href.split('?')[0];
      }

      // Meta description
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) result.meta_description = metaDesc.content?.slice(0, 300);

      // Title
      result.page_title = document.title?.slice(0, 200);

      // Tech stack detection
      const techStack = [];
      if (html.includes('wp-content')) techStack.push('WordPress');
      if (html.includes('wix.com')) techStack.push('Wix');
      if (html.includes('squarespace')) techStack.push('Squarespace');
      if (html.includes('shopify')) techStack.push('Shopify');
      if (html.includes('elementor')) techStack.push('Elementor');
      if (html.includes('googletagmanager')) techStack.push('GTM');
      if (html.includes('google-analytics') || html.includes('gtag')) techStack.push('GA');
      if (html.includes('fbq(')) techStack.push('FB Pixel');
      if (techStack.length > 0) result.tech_stack = techStack;

      // SSL check
      result.has_ssl = window.location.protocol === 'https:';

      // Services detection
      const bodyText = document.body?.textContent?.toLowerCase() || '';
      const services = [];
      const keywords = ['ac repair', 'installation', 'maintenance', 'heating', 'furnace', 'heat pump', 'duct cleaning', 'mini split', 'commercial', 'residential'];
      for (const kw of keywords) {
        if (bodyText.includes(kw)) services.push(kw);
      }
      if (services.length > 0) result.services_offered = services;

      return result;
    });

    return enrichment;
  } catch (err) {
    return { enrichment_error: err.message };
  } finally {
    await page.close();
  }
}

// === FULL PIPELINE: SCRAPE + DEDUP + ENRICH + STORE ===
async function runScrapePipeline(options = {}) {
  const {
    query = 'HVAC contractor Miami FL',
    maxResults = 20,
    enrichWebsites = true,
    validateEmails = true,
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
    // Step 1: Scrape Google Maps
    const scraped = await scrapeGoogleMaps(query, maxResults);
    report.scraped = scraped.length;

    for (const item of scraped) {
      // Step 2: Dedup check
      if (isDuplicate(item)) {
        report.duplicates_filtered++;
        continue;
      }

      let leadData = {
        name: item.name,
        company: item.name,
        city: 'Miami',
        phone: item.phone || null,
        source: 'google_maps_headless',
        rating: item.rating,
        reviews: item.reviews,
        address: item.address
      };

      // Step 3: Enrich from website
      if (enrichWebsites && item.website) {
        try {
          const webEnrichment = await enrichWebsite(item.website);
          leadData = { ...leadData, ...webEnrichment, website: item.website };
          report.enriched++;

          // Validate email if found
          if (validateEmails && webEnrichment.email_found) {
            const validation = await validateEmail(webEnrichment.email_found, { checkSmtp: false });
            leadData.email_validation = validation;
            report.emails_validated++;
          }
        } catch (err) {
          report.errors.push(`Enrichment failed for ${item.name}: ${err.message}`);
        }
      }

      // Step 4: Store lead
      if (autoStore) {
        try {
          const stored = storage.addLead(leadData);
          if (stored && !stored._duplicate) {
            report.created++;
            report.leads.push(stored);

            // Store enrichment separately
            if (leadData.email_found || leadData.instagram_url || leadData.tech_stack) {
              storage.addEnrichment({
                lead_id: stored.id,
                ...leadData,
                enrichment_source: 'headless_scraper',
                confidence_score: 0.85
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
      query, scraped: report.scraped, created: report.created,
      duplicates: report.duplicates_filtered, enriched: report.enriched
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