/**
 * Advanced Google Maps Discovery Source
 * - Dynamic feed scrolling with end-of-list & stagnation detection
 * - Geographic Zone / Neighborhood Grid expansion to surpass single-search limits
 * - Extracts company, category, rating, reviews, phone, address, dynamic city, website & Maps URL
 */
const { getStealthBrowser, applyStealthPageConfig } = require('../deep-crawler');

function unwrapGoogleRedirect(rawHref) {
  if (!rawHref) return '';
  try {
    if (rawHref.includes('google.com/url?')) {
      const u = new URL(rawHref);
      return u.searchParams.get('q') || u.searchParams.get('url') || rawHref;
    }
    return rawHref;
  } catch (_) {
    return rawHref;
  }
}

function inferCityFromQueryOrLocation(query = '', location = '') {
  if (location && location.trim()) {
    return location.split(',')[0].split('-')[0].trim();
  }
  // Common pattern: "<nicho> em <Cidade>" or "<nicho> <Cidade> <UF>"
  const emMatch = query.match(/\bem\s+([A-ZÀ-Úa-zà-ú\s]{2,35}?)(?:\s*[-,]\s*[A-Z]{2}|$)/i);
  if (emMatch) return emMatch[1].trim();

  const ufMatch = query.match(/([A-ZÀ-Ú][a-zà-ú]+(?:\s+[A-ZÀ-Úa-zà-ú]+){0,2})\s*[-,]?\s*\b(?:SP|RJ|MG|PR|SC|RS|BA|PE|CE|DF|GO|ES|MT|MS|PA|AM|MA|PB|RN|AL|SE|PI|TO|RO|AC|AP|RR|FL|TX|CA|NY)\b/);
  if (ufMatch) return ufMatch[1].trim();

  return null;
}

async function scrapeSingleMapsQuery(searchQuery, { maxResults = 25, language = 'pt-BR', proxyUrl = null } = {}) {
  const browser = await getStealthBrowser(proxyUrl);
  const page = await browser.newPage();

  try {
    await applyStealthPageConfig(page, {
      blockMedia: true,
      locale: language.startsWith('pt') ? 'pt-BR,pt;q=0.9,en-US;q=0.8' : 'en-US,en;q=0.9'
    });

    const hl = language.startsWith('pt') ? 'pt-BR' : 'en';
    const searchUrl = `https://www.google.com/maps/search/${encodeURIComponent(searchQuery)}?hl=${hl}`;
    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });

    // Handle optional Google consent dialog if shown
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const acceptBtn = buttons.find(b => {
        const t = (b.textContent || '').toLowerCase();
        return t.includes('aceitar tudo') || t.includes('accept all') || t.includes('concordo');
      });
      if (acceptBtn) acceptBtn.click();
    }).catch(() => {});

    await page.waitForSelector('div[role="feed"], div.Nv2PK, a.hfpxzc', { timeout: 12000 }).catch(() => null);

    // Dynamic scroll loop until maxResults, end-of-list, or stagnation
    let previousCount = 0;
    let stagnantRounds = 0;
    const maxScrolls = Math.min(25, Math.max(4, Math.ceil(maxResults / 6)));

    for (let i = 0; i < maxScrolls; i++) {
      const state = await page.evaluate(() => {
        const feed = document.querySelector('div[role="feed"]') || document.documentElement;
        feed.scrollTop += 1100;
        const count = document.querySelectorAll('div.Nv2PK, div.THOPZb').length;
        const endMarker = Boolean(document.querySelector('span.HlvSq'));
        return { count, endMarker };
      });

      if (state.count >= maxResults || state.endMarker) break;

      if (state.count === previousCount) {
        stagnantRounds++;
        if (stagnantRounds >= 3) break;
      } else {
        stagnantRounds = 0;
        previousCount = state.count;
      }

      await new Promise(r => setTimeout(r, 1100 + Math.floor(Math.random() * 500)));
    }

    const rawItems = await page.evaluate((max) => {
      const items = [];
      const cards = document.querySelectorAll('div.Nv2PK, div.THOPZb');

      cards.forEach((card) => {
        if (items.length >= max) return;

        const anchor = card.querySelector('a.hfpxzc');
        const nameEl = card.querySelector('div.qBF1Pd, div.fontHeadlineSmall, span.OSrXXb');
        const ratingEl = card.querySelector('span.MW4Dtb');
        const reviewsEl = card.querySelector('span.UY7F9, span.RDApEe');
        const websiteEl = card.querySelector('a.lcr4fd, a[data-value="Website"], a[data-value="Site"], a.yYlJEf, a.csTYVe');
        const phoneEl = card.querySelector('span.UsdlK, span.ZazGxb');

        // Extract category & address lines from W4Efsd metadata blocks
        const metaSpans = Array.from(card.querySelectorAll('div.W4Efsd span'))
          .map(s => (s.textContent || '').replace(/^[·•\s]+|[·•\s]+$/g, '').trim())
          .filter(t => t.length > 1 && !/^\d[.,]\d$/.test(t) && !/^\(\d/.test(t));

        const name = (nameEl?.textContent || anchor?.getAttribute('aria-label') || '').trim();
        if (!name || name.length < 2 || name === 'Resultados' || name === 'Results') return;

        const category = metaSpans[0] || null;
        const addressCandidate = metaSpans.find(t => /\d/.test(t) && (t.includes(',') || t.includes('-') || /rua|av\.|avenida|alameda|rodovia|st\b|ave\b|blvd\b/i.test(t))) || metaSpans[1] || '';

        const ratingText = (ratingEl?.textContent || '').replace(',', '.').trim();
        const rating = ratingText ? parseFloat(ratingText) : null;
        const reviewsDigits = (reviewsEl?.textContent || '').replace(/\D/g, '');
        const reviews = reviewsDigits ? parseInt(reviewsDigits, 10) : null;

        items.push({
          name,
          category,
          address: addressCandidate,
          phone: (phoneEl?.textContent || '').trim() || null,
          rating: Number.isFinite(rating) ? rating : null,
          reviews: Number.isFinite(reviews) ? reviews : null,
          website: websiteEl ? websiteEl.href : '',
          maps_url: anchor ? anchor.href : ''
        });
      });

      return items;
    }, maxResults);

    return rawItems.map(item => ({
      ...item,
      website: unwrapGoogleRedirect(item.website),
      source: 'google_maps_headless'
    }));
  } catch (err) {
    console.error(`[GoogleMapsSource] Error for "${searchQuery}":`, err.message);
    return [];
  } finally {
    await page.close().catch(() => {});
  }
}

/**
 * Multi-zone / Grid Google Maps Scraper
 * Supports `zones` (array of neighborhoods/regions) to multiply discovery depth cleanly.
 */
async function discoverFromGoogleMaps(options = {}) {
  const {
    query = '',
    location = '',
    zones = [],
    maxResults = 25,
    language = 'pt-BR',
    proxyUrl = null
  } = options;

  const baseCity = inferCityFromQueryOrLocation(query, location);
  const searchQueries = [];

  if (Array.isArray(zones) && zones.length > 0) {
    for (const z of zones) {
      const locStr = location ? `${z}, ${location}` : z;
      searchQueries.push({ q: `${query} ${locStr}`.trim(), zone: z });
    }
  } else {
    const fullQuery = location && !query.toLowerCase().includes(location.toLowerCase())
      ? `${query} ${location}`.trim()
      : query.trim();
    searchQueries.push({ q: fullQuery, zone: null });
  }

  const perQueryCap = Math.max(10, Math.ceil(maxResults / searchQueries.length) + 5);
  const seenKeys = new Set();
  const collected = [];

  for (const sq of searchQueries) {
    if (collected.length >= maxResults) break;

    const batch = await scrapeSingleMapsQuery(sq.q, {
      maxResults: perQueryCap,
      language,
      proxyUrl
    });

    for (const item of batch) {
      if (collected.length >= maxResults) break;
      const dedupKey = `${item.name.toLowerCase()}|${(item.phone || item.website || item.address || '').toLowerCase()}`;
      if (seenKeys.has(dedupKey)) continue;
      seenKeys.add(dedupKey);

      collected.push({
        ...item,
        company: item.name,
        city: baseCity || sq.zone || null,
        zone: sq.zone,
        discovery_query: sq.q
      });
    }
  }

  return collected;
}

module.exports = {
  discoverFromGoogleMaps,
  scrapeSingleMapsQuery,
  inferCityFromQueryOrLocation,
  unwrapGoogleRedirect
};
