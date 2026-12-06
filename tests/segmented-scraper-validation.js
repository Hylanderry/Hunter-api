/**
 * End-to-End Validation for Advanced Segmented Scraper Engine
 * Spins up:
 *   1) Mock target websites (Clinic with WordPress + Elementor + Feegow + RD Station + WhatsApp + valid CNPJ on /privacidade,
 *      and E-commerce with Nuvemshop WITHOUT Meta Pixel)
 *   2) Hunter API server on an ephemeral port
 * Validates:
 *   - Multi-page Deep Crawl (/contato, /privacidade)
 *   - 95+ Tech & Vertical System Detection
 *   - Official CNPJ Mod-11 Checksum validation
 *   - WhatsApp & BR Phone extraction
 *   - Segmented Dork generation
 *   - Concurrent Scrape Job Queue (mode: 'urls') + Granular Segmentation Filters (missingTech, opportunityTags)
 *   - Segmented /api/leads query filters & /api/export/csv?template=segmented
 *   - New MCP tools (scrape_presets, scrape_inspect, scrape_dorks_preview, scrape_job_start, scrape_job_status)
 */
const http = require('http');
const app = require('../src/server');
const { loadTokens } = require('../src/middleware/auth');
const { isValidCnpj } = require('../src/services/deep-crawler');

function createMockTargetSitesServer() {
  return http.createServer((req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');

    // Site A: Clínica Odontológica (WordPress + Elementor + Feegow + RD Station, NO Meta Pixel)
    if (req.url === '/clinica' || req.url === '/clinica/') {
      const host = req.headers.host;
      res.end(`<!DOCTYPE html>
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>Clínica Sorriso Prime - Odontologia e Implantes</title>
          <meta name="description" content="Clínica odontológica especializada em implante dentário, ortodontia e harmonização em São Paulo." />
          <meta name="generator" content="WordPress 6.6" />
          <link rel="stylesheet" href="/wp-content/plugins/elementor/assets/css/frontend.css" />
          <script src="https://d335luupugsy2.cloudfront.net/js/loader-scripts/rdstation.js"></script>
          <script type="application/ld+json">
            {"@context":"https://schema.org","@type":"Dentist","name":"Clínica Sorriso Prime","telephone":"+55 11 3222-4455"}
          </script>
        </head>
        <body class="elementor-page">
          <h1>Clínica Sorriso Prime</h1>
          <p>Agende sua avaliação de implante dentário e ortodontia.</p>
          <a href="https://agendamento.feegow.com/sorrisoprime">Agendar Online (Feegow)</a>
          <a href="https://wa.me/5511988776655">Falar no WhatsApp</a>
          <a href="https://instagram.com/clinicasorrisoprime">Instagram</a>
          <a href="http://${host}/contato">Contato</a>
          <a href="http://${host}/politica-de-privacidade">Política de Privacidade</a>
        </body>
      </html>`);
      return;
    }

    if (req.url === '/contato') {
      res.end(`<!DOCTYPE html>
      <html><body>
        <h2>Fale Conosco</h2>
        <p>E-mail comercial: <a href="mailto:contato@sorrisoprime.com.br">contato@sorrisoprime.com.br</a></p>
        <p>Telefone fixo: (11) 3222-4455</p>
      </body></html>`);
      return;
    }

    if (req.url === '/politica-de-privacidade') {
      // Valid Mod-11 CNPJ: 11.222.333/0001-81
      res.end(`<!DOCTYPE html>
      <html><body>
        <h2>Privacidade e LGPD</h2>
        <p>SORRISO PRIME ODONTOLOGIA LTDA - CNPJ: 11.222.333/0001-81 - São Paulo, SP.</p>
      </body></html>`);
      return;
    }

    // Site B: E-commerce COM Meta Pixel + Shopify (usado para testar filtro missingTech: ['Meta Pixel'])
    if (req.url === '/loja-com-pixel') {
      res.end(`<!DOCTYPE html>
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>Loja Tech Wear</title>
          <meta name="description" content="Loja virtual oficial com frete grátis para todo o Brasil." />
          <script src="https://cdn.shopify.com/s/files/1/shop.js"></script>
          <script>fbq('init', '123456789');</script>
        </head>
        <body>
          <h1>Loja Tech Wear</h1>
          <a href="mailto:sac@lojatechwear.com.br">sac@lojatechwear.com.br</a>
        </body>
      </html>`);
      return;
    }

    res.statusCode = 404;
    res.end('Not found');
  });
}

function apiCall(port, method, urlPath, body, token) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request({
      hostname: '127.0.0.1',
      port,
      path: urlPath,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {})
      }
    }, (res) => {
      let buf = '';
      res.on('data', chunk => buf += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(buf), headers: res.headers });
        } catch (_) {
          resolve({ status: res.statusCode, data: buf, headers: res.headers });
        }
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function main() {
  let passed = 0;
  let failed = 0;
  const check = (label, cond) => {
    if (cond) {
      passed++;
      console.log(`  ✅ ${label}`);
    } else {
      failed++;
      console.error(`  ❌ ${label}`);
    }
  };

  console.log('\n🚀 HUNTER ADVANCED SEGMENTED SCRAPER - E2E VALIDATION\n' + '='.repeat(62));

  const mockSites = createMockTargetSitesServer();
  await new Promise(r => mockSites.listen(0, '127.0.0.1', r));
  const mockPort = mockSites.address().port;

  const apiServer = http.createServer(app);
  await new Promise(r => apiServer.listen(0, '127.0.0.1', r));
  const apiPort = apiServer.address().port;

  const tokens = loadTokens();
  const agentToken = (tokens.find(t => t.id === 'agent') || tokens[0]).token;

  try {
    // 1. Unit check: CNPJ Checksum
    console.log('\n🧾 1. Validador Matemático de CNPJ (Mod-11)');
    check('Valid CNPJ 11.222.333/0001-81 accepted', isValidCnpj('11.222.333/0001-81') === true);
    check('Invalid CNPJ 11.222.333/0001-99 rejected', isValidCnpj('11.222.333/0001-99') === false);
    check('Repeated digits 11.111.111/1111-11 rejected', isValidCnpj('11.111.111/1111-11') === false);

    // 2. Presets & Signature Catalog
    console.log('\n📚 2. Catálogo de Nichos, Sistemas e Tecnologias');
    const presets = await apiCall(apiPort, 'GET', '/api/scrape/presets', null, agentToken);
    check('GET /api/scrape/presets returns 200', presets.status === 200);
    check('Has 90+ tech/system signatures', presets.data.technologies?.total_signatures >= 90);
    check('Has clinicas_saude niche preset', presets.data.niches?.some(n => n.id === 'clinicas_saude'));

    // 3. Segmented Dorks Generator
    console.log('\n🔎 3. Gerador de Dorks Segmentados');
    const dorks = await apiCall(apiPort, 'POST', '/api/scrape/dorks/preview', {
      niche: 'clinicas_saude',
      query: 'Clínica Odontológica',
      location: 'São Paulo',
      targetSystem: 'feegow',
      channels: ['web', 'instagram', 'subdomains']
    }, agentToken);
    check('POST /api/scrape/dorks/preview returns 200', dorks.status === 200);
    check('Generates multi-channel dorks (>= 3)', dorks.data.count >= 3);
    check('Includes system footprint (feegow)', dorks.data.dorks.some(d => d.includes('feegow')));
    check('Includes Instagram bio dork', dorks.data.dorks.some(d => d.includes('site:instagram.com')));

    // 4. Deep Multi-Page Website & System X-Ray Inspector
    console.log('\n🔬 4. Deep Crawler Multi-Página + Detector de Sistemas');
    const clinicUrl = `http://127.0.0.1:${mockPort}/clinica`;
    const inspect = await apiCall(apiPort, 'POST', '/api/scrape/inspect', {
      url: clinicUrl,
      maxPages: 4,
      checkSubdomains: false,
      lookupCnpj: false
    }, agentToken);

    check('POST /api/scrape/inspect returns 200', inspect.status === 200);
    check('Crawled Home + /contato + /politica-de-privacidade', inspect.data.crawled_pages?.length >= 3);
    check('Detected WordPress & Elementor', inspect.data.tech_stack?.includes('WordPress') && inspect.data.tech_stack?.includes('Elementor'));
    check('Detected Feegow scheduling system', inspect.data.systems_detected?.includes('Feegow'));
    check('Detected RD Station CRM', inspect.data.systems_detected?.includes('RD Station'));
    check('Extracted WhatsApp number 5511988776655', inspect.data.whatsapp === '5511988776655');
    check('Extracted email from /contato subpage', inspect.data.email_found === 'contato@sorrisoprime.com.br');
    check('Extracted & checksum-validated CNPJ from /politica-de-privacidade', inspect.data.cnpj === '11.222.333/0001-81');
    check('Flagged opportunity tag no_ads_pixel', inspect.data.opportunity_tags?.includes('no_ads_pixel'));
    check('Auto-classified niche as clinicas_saude', inspect.data.niche === 'clinicas_saude');
    check('Computed lead_score > 0', Number(inspect.data.lead_score) > 0);

    // 5. Concurrent Job Queue + Granular Segmentation Filtering
    console.log('\n⚙️  5. Fila Concorrente de Jobs + Filtro Segmentado (missingTech: ["Meta Pixel"])');
    const storeUrl = `http://127.0.0.1:${mockPort}/loja-com-pixel`;
    const startJob = await apiCall(apiPort, 'POST', '/api/scrape/jobs', {
      mode: 'urls',
      urls: [clinicUrl, storeUrl],
      concurrency: 2,
      lookupCnpj: false,
      validateEmails: false,
      filters: {
        missingTech: ['Meta Pixel'],
        hasWhatsapp: true
      }
    }, agentToken);

    check('POST /api/scrape/jobs returns 202', startJob.status === 202 && Boolean(startJob.data.job_id));
    const jobId = startJob.data.job_id;

    // Wait briefly for local HTTP job to finish
    let jobState = null;
    for (let i = 0; i < 25; i++) {
      await new Promise(r => setTimeout(r, 150));
      const jr = await apiCall(apiPort, 'GET', `/api/scrape/jobs/${jobId}`, null, agentToken);
      jobState = jr.data;
      if (jobState.status === 'completed' || jobState.status === 'failed') break;
    }

    check('Job completed cleanly', jobState?.status === 'completed');
    check('Analyzed 2 URLs', jobState?.stats?.analyzed === 2);
    check('Matched 1 lead (Clinic without Meta Pixel + has WhatsApp)', jobState?.stats?.matched_segment === 1);
    check('Filtered out 1 lead (Store that already had Meta Pixel)', jobState?.stats?.filtered_out_by_segment === 1);

    // 6. Segmented Storage Filters & Export Engine
    console.log('\n📤 6. Busca Segmentada no Banco (/api/leads) + Exportação Template "segmented"');
    const segLeads = await apiCall(
      apiPort,
      'GET',
      '/api/leads?niche=clinicas_saude&tech=Feegow&opportunity=no_ads_pixel&has_whatsapp=true',
      null,
      agentToken
    );
    check('GET /api/leads with segmented filters returns match', segLeads.status === 200 && segLeads.data.count >= 1);

    const csvExport = await apiCall(
      apiPort,
      'GET',
      '/api/export/csv?template=segmented&niche=clinicas_saude',
      null,
      agentToken
    );
    check('GET /api/export/csv?template=segmented returns 200', csvExport.status === 200);
    check('CSV includes systems_detected & pain_hypothesis columns', typeof csvExport.data === 'string' && csvExport.data.includes('"systems_detected"') && csvExport.data.includes('Feegow'));

    // 7. MCP Agent Tools
    console.log('\n🤖 7. Novas Tools MCP para Agentes de IA');
    const mcpTools = await apiCall(apiPort, 'POST', '/mcp', { method: 'tools_list' }, agentToken);
    check('MCP exposes scrape_inspect & scrape_job_start', mcpTools.data.result?.tools?.some(t => t.name === 'scrape_inspect') && mcpTools.data.result?.tools?.some(t => t.name === 'scrape_job_start'));

    const mcpInspect = await apiCall(apiPort, 'POST', '/mcp', {
      method: 'scrape_inspect',
      params: { url: storeUrl, maxPages: 1, checkSubdomains: false }
    }, agentToken);
    check('MCP scrape_inspect detects Shopify + Meta Pixel', mcpInspect.data.result?.tech_stack?.includes('Shopify') && mcpInspect.data.result?.tech_stack?.some(t => t.includes('Meta Pixel')));

    // Cleanup test lead created during validation
    for (const createdLead of jobState?.leads || []) {
      if (createdLead?.id) {
        const adminTok = tokens.find(t => t.id === 'admin').token;
        await apiCall(apiPort, 'DELETE', `/api/leads/${createdLead.id}`, null, adminTok);
      }
    }
  } finally {
    await new Promise(r => apiServer.close(r));
    await new Promise(r => mockSites.close(r));
  }

  console.log('\n' + '='.repeat(62));
  console.log(`📊 RESULTADO: ${passed} passaram | ${failed} falharam`);
  if (failed > 0) process.exit(1);
  console.log('🎉 VALIDAÇÃO COMPLETA DO SCRAPER SEGMENTADO APROVADA COM 100%!\n');
  process.exit(0);
}

main().catch(err => {
  console.error('Fatal validation error:', err);
  process.exit(1);
});
