/**
 * Advanced Technology, System & Infrastructure Detector (Wappalyzer / BuiltWith style)
 * Detects 95+ CMS, E-commerce, Frameworks, SaaS/Vertical Systems, CRMs, Chatbots,
 * Payment Gateways, Ad Pixels, and Hosting/CDN signatures from HTML, scripts, headers & cookies.
 */
const cheerio = require('cheerio');

const LINK_AGGREGATOR_DOMAINS = [
  'linktr.ee',
  'bio.site',
  'beacons.ai',
  'stan.store',
  'campsite.bio',
  'taplink.cc',
  'carrd.co',
  'msha.ke',
  'lnk.bio',
  'bit.ly',
  'canva.site',
  'my.canva.site',
  'solo.to',
  'bento.me',
  'mez.ink',
  'keepo.io'
];

// === SIGNATURE CATALOG ===
// Fields supported per signature:
//   category: cms | ecommerce | frameworks | page_builders | scheduling_vertical | crm_marketing | chat_support | payments | analytics_ads | hosting_cdn_security
//   patterns: array of RegExp or substring (case-insensitive) matched against HTML + script/link URLs
//   headers: object { headerNameLower: RegExp | substring }
//   cookies: array of cookie name substrings
//   meta: object { metaNameOrGenerator: RegExp | substring }
const SIGNATURES = [
  // --- CMS ---
  { name: 'WordPress', category: 'cms', patterns: ['/wp-content/', '/wp-includes/', 'wp-json'], meta: { generator: 'wordpress' } },
  { name: 'Wix', category: 'cms', patterns: ['static.parastorage.com', 'wix.com', 'wixstatic.com', '_wix_browser_sess'], meta: { generator: 'wix.com' } },
  { name: 'Webflow', category: 'cms', patterns: ['assets.website-files.com', 'webflow.js', 'data-wf-site', 'cdn.prod.website-files.com'], meta: { generator: 'webflow' } },
  { name: 'Squarespace', category: 'cms', patterns: ['static1.squarespace.com', 'squarespace-cdn.com', 'SQUARESPACE_CONTEXT'] },
  { name: 'Framer', category: 'cms', patterns: ['framerusercontent.com', ' data-framer-', 'framer.com/m/'] },
  { name: 'Bubble', category: 'cms', patterns: ['bubble.io', '_bubble_page_', 'dhtiece9044ep.cloudfront.net'] },
  { name: 'Duda', category: 'cms', patterns: ['irp.cdn-website.com', 'lirp.cdn-website.com', 'dmAPI'] },
  { name: 'Joomla', category: 'cms', patterns: ['/media/jui/', '/components/com_'], meta: { generator: 'joomla' } },
  { name: 'Drupal', category: 'cms', patterns: ['Drupal.settings', '/sites/default/files/'], meta: { generator: 'drupal' } },
  { name: 'Ghost', category: 'cms', patterns: ['ghost-sdk', '/ghost/api/'], meta: { generator: 'ghost' } },
  { name: 'Google Sites', category: 'cms', patterns: ['sites.google.com', 'gstatic.com/_/atari/'] },
  { name: 'Blogger', category: 'cms', patterns: ['blogger.com/static', 'blogspot.com'], meta: { generator: 'blogger' } },

  // --- E-COMMERCE ---
  { name: 'Shopify', category: 'ecommerce', patterns: ['cdn.shopify.com', 'Shopify.theme', 'myshopify.com'], headers: { 'x-shopify-stage': '' } },
  { name: 'WooCommerce', category: 'ecommerce', patterns: ['woocommerce', 'wc-blocks', '/wp-content/plugins/woocommerce/'] },
  { name: 'VTEX', category: 'ecommerce', patterns: ['vteximg.com.br', 'vtexassets.com', '__RUNTIME__', 'vtexcommercestable'], headers: { 'x-vtex-root-path': '' } },
  { name: 'Nuvemshop', category: 'ecommerce', patterns: ['d26lpennugtm8s.cloudfront.net', 'nuvemshop.com.br', 'tiendanube.com', 'LS.store'] },
  { name: 'Tray', category: 'ecommerce', patterns: ['tray.com.br', 'images.tcdn.com.br', 'data-tray-'] },
  { name: 'Loja Integrada', category: 'ecommerce', patterns: ['lojaintegrada.com.br', 'cdn.awsli.com.br'] },
  { name: 'Yampi', category: 'ecommerce', patterns: ['yampi.com.br', 'api.dooki.com.br', 'seguro.'] },
  { name: 'Cartpanda', category: 'ecommerce', patterns: ['cartpanda.com', 'assets.mycartpanda.com'] },
  { name: 'Bagy', category: 'ecommerce', patterns: ['bagy.com.br', 'dooca.store', 'cdn.dooca.store'] },
  { name: 'Magento', category: 'ecommerce', patterns: ['Mage.Cookies', '/static/version', 'magento_'], cookies: ['mage-cache-sessid'] },
  { name: 'PrestaShop', category: 'ecommerce', patterns: ['prestashop', '/themes/classic/assets/'], meta: { generator: 'prestashop' } },
  { name: 'Wake Commerce', category: 'ecommerce', patterns: ['fbits.net', 'wakecommerce.com.br'] },

  // --- FRAMEWORKS & STACK ---
  { name: 'Next.js', category: 'frameworks', patterns: ['/_next/static/', '__NEXT_DATA__', 'next-route-announcer'], headers: { 'x-powered-by': 'next.js' } },
  { name: 'Nuxt', category: 'frameworks', patterns: ['/_nuxt/', '__NUXT__'] },
  { name: 'React', category: 'frameworks', patterns: ['data-reactroot', 'react-dom', '__REACT_DEVTOOLS_GLOBAL_HOOK__'] },
  { name: 'Vue.js', category: 'frameworks', patterns: ['data-v-', 'vue.runtime', 'vue.global', '__VUE__'] },
  { name: 'Angular', category: 'frameworks', patterns: ['ng-version=', 'ng-app=', 'zone.js'] },
  { name: 'SvelteKit', category: 'frameworks', patterns: ['__sveltekit_', 'data-sveltekit-'] },
  { name: 'Astro', category: 'frameworks', patterns: ['astro-island', 'astro-slot'], meta: { generator: 'astro' } },
  { name: 'Laravel', category: 'frameworks', patterns: ['laravel_session', 'livewire'], cookies: ['laravel_session', 'xsrf-token'] },
  { name: 'Django', category: 'frameworks', patterns: ['csrfmiddlewaretoken'], cookies: ['csrftoken'] },
  { name: 'ASP.NET', category: 'frameworks', patterns: ['__VIEWSTATE', 'aspnetForm'], headers: { 'x-aspnet-version': '', 'x-powered-by': 'asp.net' } },
  { name: 'PHP', category: 'frameworks', patterns: ['.php?'], headers: { 'x-powered-by': 'php' }, cookies: ['phpsessid'] },

  // --- PAGE BUILDERS / LANDING PAGES ---
  { name: 'Elementor', category: 'page_builders', patterns: ['elementor-frontend', '/wp-content/plugins/elementor/', 'data-elementor-type'] },
  { name: 'Divi', category: 'page_builders', patterns: ['et-boc', '/themes/Divi/', 'DIVI'] },
  { name: 'WPBakery', category: 'page_builders', patterns: ['js_composer', 'vc_row'] },
  { name: 'Bricks Builder', category: 'page_builders', patterns: ['bricks-frontend', 'brxe-'] },
  { name: 'GreatPages', category: 'page_builders', patterns: ['greatpages.com.br', 'greatsoftwares.com.br'] },
  { name: 'Atomicat', category: 'page_builders', patterns: ['atomicatpages.com', 'atomicat'] },
  { name: 'Klickpages', category: 'page_builders', patterns: ['klickpages.com.br', 'kp-section'] },

  // --- SCHEDULING & VERTICAL SYSTEMS (Clínicas, Beleza, Imobiliárias, Delivery, Infoprodutos) ---
  { name: 'Doctoralia', category: 'scheduling_vertical', patterns: ['doctoralia.com.br', 'zlwidget', 'platform.docplanner.com'] },
  { name: 'Feegow', category: 'scheduling_vertical', patterns: ['feegow.com', 'agendamento.feegow'] },
  { name: 'iClinic', category: 'scheduling_vertical', patterns: ['iclinic.com.br', 'agendar.iclinic'] },
  { name: 'Amplimed', category: 'scheduling_vertical', patterns: ['amplimed.com.br'] },
  { name: 'Clinicarx', category: 'scheduling_vertical', patterns: ['clinicarx.com.br'] },
  { name: 'Trinks', category: 'scheduling_vertical', patterns: ['trinks.com', 'trinks.com.br'] },
  { name: 'Booksy', category: 'scheduling_vertical', patterns: ['booksy.com'] },
  { name: 'AppBarber', category: 'scheduling_vertical', patterns: ['appbarber.com.br'] },
  { name: 'Calendly', category: 'scheduling_vertical', patterns: ['calendly.com', 'assets.calendly.com'] },
  { name: 'Cal.com', category: 'scheduling_vertical', patterns: ['cal.com/', 'app.cal.com'] },
  { name: 'Acuity Scheduling', category: 'scheduling_vertical', patterns: ['acuityscheduling.com', 'squarespacescheduling.com'] },
  { name: 'SimplyBook.me', category: 'scheduling_vertical', patterns: ['simplybook.me', 'simplybook.it'] },
  { name: 'Vista Software (Imob)', category: 'scheduling_vertical', patterns: ['vistasoft.com.br', 'vistahost.com.br'] },
  { name: 'Jetimob (Imob)', category: 'scheduling_vertical', patterns: ['jetimob.com', 'cdn.jetimob'] },
  { name: 'Kenlo / inGaia (Imob)', category: 'scheduling_vertical', patterns: ['kenlo.com.br', 'ingaia.com.br', 'ingaiasites'] },
  { name: 'Imoview / Universal (Imob)', category: 'scheduling_vertical', patterns: ['imoview.com.br', 'universalsoftware.com.br'] },
  { name: 'iFood', category: 'scheduling_vertical', patterns: ['ifood.com.br/delivery'] },
  { name: 'Anota AI', category: 'scheduling_vertical', patterns: ['anota.ai', 'pedido.anota.ai'] },
  { name: 'Goomer', category: 'scheduling_vertical', patterns: ['goomer.app'] },
  { name: 'Cardápio Web', category: 'scheduling_vertical', patterns: ['cardapioweb.com'] },
  { name: 'Saipos', category: 'scheduling_vertical', patterns: ['saipos.com'] },
  { name: 'Hotmart', category: 'scheduling_vertical', patterns: ['hotmart.com', 'pay.hotmart.com', 'static-media.hotmart.com'] },
  { name: 'Kiwify', category: 'scheduling_vertical', patterns: ['kiwify.com.br', 'pay.kiwify.com.br'] },
  { name: 'Eduzz', category: 'scheduling_vertical', patterns: ['eduzz.com', 'sun.eduzz.com'] },
  { name: 'Memberkit / Cademí', category: 'scheduling_vertical', patterns: ['memberkit.com.br', 'cademi.com.br'] },

  // --- CRM & MARKETING AUTOMATION ---
  { name: 'RD Station', category: 'crm_marketing', patterns: ['d335luupugsy2.cloudfront.net', 'rdstation.com.br', 'rdstation.com', 'RdstationPopup'] },
  { name: 'HubSpot', category: 'crm_marketing', patterns: ['js.hs-scripts.com', 'js.hsforms.net', 'hubspot.com', '_hsq'], cookies: ['hubspotutk'] },
  { name: 'ActiveCampaign', category: 'crm_marketing', patterns: ['trackcmp.net', 'activehosted.com', 'vgo('] },
  { name: 'Mailchimp', category: 'crm_marketing', patterns: ['chimpstatic.com', 'list-manage.com', 'mc.us'] },
  { name: 'Pipedrive', category: 'crm_marketing', patterns: ['pipedrivewebforms.com', 'leadbooster-chat.pipedrive.com'] },
  { name: 'Salesforce', category: 'crm_marketing', patterns: ['force.com', 'pardot.com', 'salesforceliveagent'] },
  { name: 'Leadlovers', category: 'crm_marketing', patterns: ['leadlovers.com', 'llimages.com', 'blob.core.windows.net/leadlovers'] },
  { name: 'Mautic', category: 'crm_marketing', patterns: ['mtc.js', 'MauticTrackingObject'] },
  { name: 'Kommo (amoCRM)', category: 'crm_marketing', patterns: ['kommo.com', 'amocrm.com', 'crm.kommo.com'] },
  { name: 'Klaviyo', category: 'crm_marketing', patterns: ['static.klaviyo.com', '_learnq'] },
  { name: 'Brevo (Sendinblue)', category: 'crm_marketing', patterns: ['sibautomation.com', 'brevo.com', 'sendinblue.com'] },

  // --- CHATBOTS & CUSTOMER SUPPORT ---
  { name: 'WhatsApp Widget', category: 'chat_support', patterns: ['wa.me/', 'api.whatsapp.com/send', 'web.whatsapp.com/send', 'join.chat', 'wati.io', 'ht-ctc-chat', 'qlwapp'] },
  { name: 'JivoChat', category: 'chat_support', patterns: ['code.jivosite.com', 'jivochat.com'] },
  { name: 'Tawk.to', category: 'chat_support', patterns: ['embed.tawk.to', 'Tawk_API'] },
  { name: 'Intercom', category: 'chat_support', patterns: ['widget.intercom.io', 'intercomSettings'] },
  { name: 'Zendesk', category: 'chat_support', patterns: ['static.zdassets.com', 'zendesk.com/embeddable'] },
  { name: 'Crisp', category: 'chat_support', patterns: ['client.crisp.chat', '$crisp'] },
  { name: 'ManyChat', category: 'chat_support', patterns: ['manychat.com', 'mccdn.me'] },
  { name: 'Zenvia / Sirena', category: 'chat_support', patterns: ['zenvia.com', 'getsirena.com'] },
  { name: 'Take Blip', category: 'chat_support', patterns: ['blip.ai', 'unpkg.com/blip-chat-widget'] },
  { name: 'Botconversa', category: 'chat_support', patterns: ['botconversa.com.br'] },
  { name: 'Chatwoot', category: 'chat_support', patterns: ['chatwootSDK', '/packs/js/sdk.js'] },
  { name: 'Octadesk', category: 'chat_support', patterns: ['octadesk.services', 'octadesk.com'] },
  { name: 'Huggy', category: 'chat_support', patterns: ['huggy.io', 'widget.huggy.chat'] },

  // --- PAYMENTS ---
  { name: 'Stripe', category: 'payments', patterns: ['js.stripe.com', 'checkout.stripe.com'] },
  { name: 'Mercado Pago', category: 'payments', patterns: ['mercadopago.com', 'http2.mlstatic.com/storage/homes-korriban', 'sdk.mercadopago.com'] },
  { name: 'PagSeguro / PagBank', category: 'payments', patterns: ['pagseguro.uol.com.br', 'assets.pagseguro.com.br', 'pagbank.com.br'] },
  { name: 'Asaas', category: 'payments', patterns: ['asaas.com'] },
  { name: 'Pagar.me', category: 'payments', patterns: ['assets.pagar.me', 'pagar.me'] },
  { name: 'Iugu', category: 'payments', patterns: ['js.iugu.com', 'iugu.com'] },
  { name: 'PayPal', category: 'payments', patterns: ['paypal.com/sdk/js', 'paypalobjects.com'] },
  { name: 'Appmax', category: 'payments', patterns: ['appmax.com.br'] },

  // --- ANALYTICS & PAID ADS PIXELS ---
  { name: 'Google Tag Manager', category: 'analytics_ads', patterns: ['googletagmanager.com/gtm.js', 'googletagmanager.com/ns.html', 'gtm-'] },
  { name: 'Google Analytics 4', category: 'analytics_ads', patterns: ['googletagmanager.com/gtag/js', 'google-analytics.com/g/collect', 'google-analytics.com/analytics.js'] },
  { name: 'Meta Pixel (Facebook Ads)', category: 'analytics_ads', patterns: ['connect.facebook.net/', 'fbq(', 'facebook.com/tr?id=', 'facebook.com/tr/?id='], meta: { 'facebook-domain-verification': '' } },
  { name: 'Google Ads Conversion', category: 'analytics_ads', patterns: ['googleadservices.com/pagead/conversion', 'googleads.g.doubleclick.net', 'gtag(\'config\', \'aw-', 'gtag("config", "aw-'] },
  { name: 'TikTok Pixel', category: 'analytics_ads', patterns: ['analytics.tiktok.com', 'ttq.load'] },
  { name: 'LinkedIn Insight Tag', category: 'analytics_ads', patterns: ['snap.licdn.com/li.lms-analytics', '_linkedin_partner_id'] },
  { name: 'Hotjar', category: 'analytics_ads', patterns: ['static.hotjar.com', 'hjSiteSettings'] },
  { name: 'Microsoft Clarity', category: 'analytics_ads', patterns: ['clarity.ms/tag/'] },
  { name: 'PostHog / Mixpanel', category: 'analytics_ads', patterns: ['app.posthog.com', 'cdn.mxpnl.com'] },
  { name: 'Cookie Consent / CMP', category: 'analytics_ads', patterns: ['cookieyes', 'cdn-cookieyes.com', 'cookiebot.com', 'onetrust', 'cookielaw.org', 'complianz', 'goadopt.io', 'adopt', 'iubenda.com'] },

  // --- HOSTING, CDN & SECURITY ---
  { name: 'Cloudflare', category: 'hosting_cdn_security', patterns: ['challenges.cloudflare.com', 'cloudflareinsights.com'], headers: { 'server': 'cloudflare', 'cf-ray': '' } },
  { name: 'Vercel', category: 'hosting_cdn_security', patterns: ['/_vercel/insights'], headers: { 'server': 'vercel', 'x-vercel-id': '' } },
  { name: 'Netlify', category: 'hosting_cdn_security', patterns: ['netlify.app'], headers: { 'server': 'netlify', 'x-nf-request-id': '' } },
  { name: 'AWS CloudFront', category: 'hosting_cdn_security', patterns: ['cloudfront.net'], headers: { 'x-amz-cf-id': '' } },
  { name: 'Hostinger', category: 'hosting_cdn_security', patterns: ['hostinger.com'], headers: { 'server': 'litespeed', 'panel': 'hpanel' } },
  { name: 'Locaweb / KingHost', category: 'hosting_cdn_security', patterns: ['locaweb.com.br', 'kinghost.net'] },
  { name: 'Google reCAPTCHA', category: 'hosting_cdn_security', patterns: ['google.com/recaptcha/', 'gstatic.com/recaptcha/'] },
  { name: 'Cloudflare Turnstile', category: 'hosting_cdn_security', patterns: ['challenges.cloudflare.com/turnstile/'] }
];

function matchRule(haystackLower, rule) {
  if (!rule && rule !== '') return false;
  if (rule === '') return Boolean(haystackLower);
  if (rule instanceof RegExp) return rule.test(haystackLower);
  return haystackLower.includes(String(rule).toLowerCase());
}

/**
 * Inspect HTML, headers, cookies and URL to detect technologies, vertical systems,
 * structured Schema.org data, and technical website health.
 */
function detectTechnologies({ html = '', headers = {}, url = '', responseTimeMs = null, sslValid = null } = {}) {
  const htmlLower = (html || '').toLowerCase();
  const normalizedHeaders = {};
  for (const [k, v] of Object.entries(headers || {})) {
    normalizedHeaders[k.toLowerCase()] = Array.isArray(v) ? v.join('; ').toLowerCase() : String(v || '').toLowerCase();
  }

  const cookieStr = normalizedHeaders['set-cookie'] || '';
  const $ = html ? cheerio.load(html) : null;

  const metaMap = {};
  const scriptSrcs = [];
  const inlineScripts = [];
  const linkHrefs = [];
  const technicalSnippets = [];
  const structuredEntities = [];

  if ($) {
    $('meta').each((_, el) => {
      const name = ($(el).attr('name') || $(el).attr('property') || '').toLowerCase().trim();
      const content = ($(el).attr('content') || '').toLowerCase().trim();
      if (name && content) metaMap[name] = content;
    });

    $('script').each((_, el) => {
      const src = $(el).attr('src');
      if (src) scriptSrcs.push(src.toLowerCase());
      const inline = $(el).html();
      if (inline && !/application\/ld\+json/i.test($(el).attr('type') || '')) {
        inlineScripts.push(inline.toLowerCase());
      }
    });

    $('link[href]').each((_, el) => {
      const href = $(el).attr('href');
      if (href) linkHrefs.push(href.toLowerCase());
    });

    // Technical DOM markers only (avoid matching visible portfolio/blog prose)
    const headHtml = ($('head').html() || '').toLowerCase();
    if (headHtml) technicalSnippets.push(headHtml);
    $('iframe[src], noscript, a[href*="wa.me"], a[href*="whatsapp.com"], a[href*="calendly.com"], a[href*="cal.com"], a[href*="doctoralia"], a[href*="hotmart"], a[href*="kiwify"], a[href*="ifood.com"]').each((_, el) => {
      technicalSnippets.push(($.html(el) || '').toLowerCase());
    });
    $('[data-elementor-type], [data-wf-site], [data-tray-], [id="__next"], [id="root"], [id="app"], [ng-version]').each((_, el) => {
      const attribs = el.attribs || {};
      technicalSnippets.push(Object.entries(attribs).map(([k, v]) => `${k}="${v}"`).join(' ').toLowerCase());
    });

    $('script[type="application/ld+json"]').each((_, el) => {
      try {
        const raw = $(el).html();
        if (!raw) return;
        const parsed = JSON.parse(raw);
        const nodes = Array.isArray(parsed)
          ? parsed
          : parsed['@graph'] && Array.isArray(parsed['@graph'])
            ? parsed['@graph']
            : [parsed];
        for (const node of nodes) {
          if (node && typeof node === 'object' && (node['@type'] || node.name)) {
            structuredEntities.push({
              type: Array.isArray(node['@type']) ? node['@type'].join(', ') : (node['@type'] || 'Unknown'),
              name: node.name || null,
              telephone: node.telephone || null,
              email: node.email || null,
              priceRange: node.priceRange || null,
              address: typeof node.address === 'object' ? node.address : null,
              sameAs: Array.isArray(node.sameAs) ? node.sameAs : []
            });
          }
        }
      } catch (_) {
        // Ignore malformed JSON-LD blocks
      }
    });
  }

  const combinedAssets = $
    ? `${technicalSnippets.join('\n')}\n${inlineScripts.join('\n')}\n${scriptSrcs.join('\n')}\n${linkHrefs.join('\n')}`
    : htmlLower;

  const detected = [];
  const byCategory = {};

  for (const sig of SIGNATURES) {
    let matched = false;

    // 1. Pattern match on HTML + asset URLs
    if (sig.patterns && sig.patterns.length > 0) {
      if (sig.name === 'Google Tag Manager') {
        matched = /\bGTM-[A-Z0-9]{5,10}\b/.test(html) || combinedAssets.includes('googletagmanager.com/gtm.js') || combinedAssets.includes('googletagmanager.com/ns.html');
      } else if (sig.name === 'Google Analytics 4') {
        matched = /\bG-[A-Z0-9]{6,12}\b/.test(html) || combinedAssets.includes('googletagmanager.com/gtag/js') || combinedAssets.includes('google-analytics.com/g/collect');
      } else if (sig.name === 'Google Ads Conversion') {
        matched = /['"`]AW-[0-9]{7,12}['"`]/.test(html) || /\bAW-[0-9]{8,12}\b/.test(html) || combinedAssets.includes('googleadservices.com/pagead/conversion');
      } else if (sig.name === 'WhatsApp Widget') {
        matched = sig.patterns.some(p => matchRule(combinedAssets, p)) || /whatsapp\.com\/send|wa\.me\/\d{8,15}/i.test(html);
      } else {
        matched = sig.patterns.some(p => matchRule(combinedAssets, p));
      }
    }

    // 2. Meta tags
    if (!matched && sig.meta) {
      for (const [mKey, mRule] of Object.entries(sig.meta)) {
        if (metaMap[mKey] && matchRule(metaMap[mKey], mRule)) {
          matched = true;
          break;
        }
      }
    }

    // 3. Headers
    if (!matched && sig.headers) {
      for (const [hKey, hRule] of Object.entries(sig.headers)) {
        if (normalizedHeaders[hKey] !== undefined && matchRule(normalizedHeaders[hKey], hRule)) {
          matched = true;
          break;
        }
      }
    }

    // 4. Cookies
    if (!matched && sig.cookies && cookieStr) {
      matched = sig.cookies.some(c => cookieStr.includes(c.toLowerCase()));
    }

    if (matched) {
      detected.push(sig.name);
      if (!byCategory[sig.category]) byCategory[sig.category] = [];
      byCategory[sig.category].push(sig.name);
    }
  }

  // Website technical health & SPA detection
  const urlLower = (url || '').toLowerCase();
  const isLinkAggregator = LINK_AGGREGATOR_DOMAINS.some(d => urlLower.includes(d));
  const hasSsl = urlLower.startsWith('https://') && sslValid !== false;
  const isMobileFriendly = Boolean(metaMap['viewport']);
  const pageTitle = $ ? ($('title').first().text() || '').trim() : '';
  const metaDescription = $ ? ($('meta[name="description"]').attr('content') || $('meta[property="og:description"]').attr('content') || '').trim() : '';
  const hasSeoMeta = Boolean(pageTitle.length >= 5 && metaDescription.length >= 20);
  const hasOpenGraph = Boolean(metaMap['og:title'] || metaMap['og:image']);

  // Detect client-only SPA shell (e.g. <div id="root"></div> with almost no visible text)
  const visibleBodyText = $ ? ($('body').text() || '').replace(/\s+/g, ' ').trim() : '';
  const hasSpaMountNode = htmlLower.includes('id="root"') || htmlLower.includes('id="app"') || htmlLower.includes('id="__next"') || htmlLower.includes('ng-version');
  const isSpaShell = Boolean(hasSpaMountNode && visibleBodyText.length < 180 && scriptSrcs.length >= 1);

  // Extract tracking IDs for precise pixel/tag auditing
  const gtmIds = [...new Set((html.match(/\bGTM-[A-Z0-9]{5,10}\b/g) || []))];
  const ga4Ids = [...new Set((html.match(/\bG-[A-Z0-9]{6,12}\b/g) || []))];
  const adsIds = [...new Set((html.match(/\bAW-[0-9]{8,12}\b/g) || []))];
  const metaPixelIds = [...new Set([
    ...[...html.matchAll(/fbq\(\s*['"]init['"]\s*,\s*['"](\d{10,20})['"]/gi)].map(m => m[1]),
    ...[...html.matchAll(/facebook\.com\/tr\/?\?id=(\d{10,20})/gi)].map(m => m[1])
  ])];
  const hasCmpConsentBanner = detected.includes('Cookie Consent / CMP');
  const usesGtm = detected.includes('Google Tag Manager') || gtmIds.length > 0;
  const usesServerSideGtm = /stape\.io|sgtm\.|metrics\.|gtm\./i.test(scriptSrcs.join('\n'));

  // Extract business/vertical systems specifically (scheduling, CRM, chat, e-commerce, payments)
  const systemsDetected = [
    ...(byCategory.scheduling_vertical || []),
    ...(byCategory.crm_marketing || []),
    ...(byCategory.chat_support || []),
    ...(byCategory.ecommerce || []),
    ...(byCategory.payments || [])
  ];

  return {
    tech_stack: detected,
    tech_by_category: byCategory,
    systems_detected: [...new Set(systemsDetected)],
    structured_data: structuredEntities,
    tracking_audit: {
      gtm_ids: gtmIds,
      ga4_ids: ga4Ids,
      google_ads_ids: adsIds,
      meta_pixel_ids: metaPixelIds,
      uses_gtm: usesGtm,
      uses_server_side_gtm: usesServerSideGtm,
      has_cmp_consent_banner: hasCmpConsentBanner,
      has_meta_domain_verification: Boolean(metaMap['facebook-domain-verification'])
    },
    health: {
      has_ssl: hasSsl,
      ssl_valid: sslValid !== false && urlLower.startsWith('https://'),
      is_mobile_friendly: isMobileFriendly,
      has_seo_meta: hasSeoMeta,
      has_open_graph: hasOpenGraph,
      has_structured_data: structuredEntities.length > 0,
      is_link_aggregator: isLinkAggregator,
      is_spa_shell: isSpaShell,
      response_time_ms: responseTimeMs,
      html_size_kb: Math.round((Buffer.byteLength(html || '', 'utf8') / 1024) * 10) / 10,
      server_header: normalizedHeaders['server'] || null
    }
  };
}

function listSignatureCatalog() {
  const categories = {};
  for (const sig of SIGNATURES) {
    if (!categories[sig.category]) categories[sig.category] = [];
    categories[sig.category].push(sig.name);
  }
  return {
    total_signatures: SIGNATURES.length,
    categories,
    link_aggregators_tracked: LINK_AGGREGATOR_DOMAINS
  };
}

module.exports = {
  SIGNATURES,
  LINK_AGGREGATOR_DOMAINS,
  detectTechnologies,
  listSignatureCatalog
};
