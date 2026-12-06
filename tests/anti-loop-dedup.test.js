/**
 * Anti-Loop, Canonical Dedup & Contact Quality Regression Tests
 * Guarantees:
 *  - Redirect loops terminate cleanly without hanging
 *  - Placeholder emails, bare social links, and numeric timestamps are filtered out
 *  - Canonical dedup catches UTM params, www/https variants, accents & LTDA suffixes
 *  - In-batch duplicate URLs in scraper-queue are crawled only once
 */
const http = require('http');
const { inspectWebsite } = require('../src/services/deep-crawler');
const { createScrapeJob, getJob } = require('../src/services/scraper-queue');
const storage = require('../src/services/storage');

async function run() {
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

  console.log('\n🛡️  ANTI-LOOP & CANONICAL DEDUP VALIDATION\n' + '='.repeat(58));

  const mockServer = http.createServer((req, res) => {
    if (req.url === '/loop-a') {
      res.writeHead(302, { Location: '/loop-b' });
      return res.end();
    }
    if (req.url === '/loop-b') {
      res.writeHead(302, { Location: '/loop-a' });
      return res.end();
    }
    if (req.url === '/dirty-site') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(`<!DOCTYPE html><html><head><title>Clínica Limpa</title></head><body>
        <p>Placeholder: voce@empresa.com.br e seu@email.com</p>
        <p>Email real: contato@clinicalimpa.com.br</p>
        <p>Timestamp ID: 1891048361</p>
        <p>Telefone real: (11) 98765-4321</p>
        <a href="https://instagram.com/">Instagram Genérico</a>
        <a href="https://instagram.com/clinicalimpa">Instagram Real</a>
      </body></html>`);
    }
    res.writeHead(404);
    res.end();
  });

  await new Promise(r => mockServer.listen(0, '127.0.0.1', r));
  const port = mockServer.address().port;

  try {
    console.log('\n1. Proteção contra Loop de Redirecionamento');
    const loopRes = await inspectWebsite(`http://127.0.0.1:${port}/loop-a`, {
      allowBrowserFallback: false,
      timeoutMs: 4000
    });
    check('Redirect loop terminated safely without hanging', loopRes.success === false);

    console.log('\n2. Filtro de E-mails Placeholder, Links Genéricos e Timestamps');
    const dirtyRes = await inspectWebsite(`http://127.0.0.1:${port}/dirty-site`, {
      allowBrowserFallback: false,
      maxPages: 1
    });
    check('Filtered placeholder emails (voce@empresa.com.br)', dirtyRes.email_found === 'contato@clinicalimpa.com.br');
    check('Ignored bare instagram.com/ and kept /clinicalimpa', dirtyRes.instagram_url === `https://instagram.com/clinicalimpa`);
    check('Ignored raw timestamp 1891048361 and kept real phone', !(dirtyRes.contacts?.phones || []).includes('1891048361') && (dirtyRes.contacts?.phones || []).some(p => p.includes('98765-4321')));

    console.log('\n3. Dedup Canônica (UTM, www, https, LTDA, acentos)');
    const leadA = storage.addLead({
      name: 'Clínica São Lucas',
      company: 'Clínica São Lucas LTDA',
      city: 'São Paulo',
      website: 'https://www.clinicasaolucas.com.br/?utm_source=google',
      phone: '+55 (11) 91122-3344',
      source: 'anti_loop_test'
    });
    check('First canonical lead created', Boolean(leadA.id) && !leadA._duplicate);

    const dupByWebsite = storage.addLead({
      name: 'Sao Lucas',
      company: 'Clinica Sao Lucas',
      city: 'Sao Paulo',
      website: 'http://clinicasaolucas.com.br/',
      source: 'anti_loop_test'
    });
    check('Duplicate caught across http/www/UTM/trailing-slash/LTDA/accents', dupByWebsite._duplicate === true);

    const dupByPhone = storage.addLead({
      name: 'Outra Razão',
      company: 'Outra Razão Social',
      city: 'Campinas',
      phone: '11911223344',
      source: 'anti_loop_test'
    });
    check('Duplicate caught by canonical phone digits', dupByPhone._duplicate === true);

    console.log('\n4. Dedup In-Batch na Fila Concorrente (mesma URL enviada 2x)');
    const job = createScrapeJob({
      mode: 'urls',
      urls: [
        `http://127.0.0.1:${port}/dirty-site`,
        `http://127.0.0.1:${port}/dirty-site?utm_medium=cpc`
      ],
      lookupCnpj: false,
      validateEmails: false,
      dryRun: true
    });

    let state = null;
    for (let i = 0; i < 20; i++) {
      await new Promise(r => setTimeout(r, 150));
      state = getJob(job.id);
      if (state.status === 'completed' || state.status === 'failed') break;
    }
    check('Job completed without looping', state?.status === 'completed');
    check('In-batch duplicate skipped before crawling (discovered === 1)', state?.stats?.discovered === 1 && state?.stats?.duplicates_filtered === 1);

    // Cleanup test lead
    if (leadA?.id) storage.deleteLead(leadA.id);
  } finally {
    await new Promise(r => mockServer.close(r));
  }

  console.log('\n' + '='.repeat(58));
  console.log(`📊 RESULTADO: ${passed} passaram | ${failed} falharam`);
  if (failed > 0) process.exit(1);
  console.log('🎉 VALIDAÇÃO ANTI-LOOP E DEDUP CANÔNICA APROVADA!\n');
  process.exit(0);
}

run().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
