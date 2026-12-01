/**
 * Lead Prospector API v2.0 - Full Validation Suite
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const tokensPath = path.join(__dirname, '../data/api_tokens.json');
const tokens = JSON.parse(fs.readFileSync(tokensPath, 'utf8'));
const adminToken = tokens.find(t => t.id === 'admin').token;
const agentToken = tokens.find(t => t.id === 'openclaw').token;

function req(method, urlPath, body, token) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: '127.0.0.1', port: 3000, path: urlPath, method,
      headers: { 'Content-Type': 'application/json' }
    };
    if (token) opts.headers['Authorization'] = 'Bearer ' + token;
    if (data) opts.headers['Content-Length'] = Buffer.byteLength(data);
    const r = http.request(opts, res => {
      let buf = ''; res.on('data', c => buf += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(buf), headers: res.headers }); }
        catch(e) { resolve({ status: res.statusCode, data: buf, headers: res.headers }); }
      });
    });
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}

async function runTests() {
  let passed = 0, failed = 0;
  function check(name, condition) {
    if (condition) { passed++; console.log('  ✅ ' + name); }
    else { failed++; console.log('  ❌ ' + name); }
  }

  console.log('\n🧪 LEAD PROSPECTOR API v2.0 - FULL VALIDATION\n');
  console.log('='.repeat(60));

  // 1. Health Check
  console.log('\n📋 1. Health Check (no auth required)');
  const health = await req('GET', '/health');
  check('Status 200', health.status === 200);
  check('Version 2.0.0', health.data.version === '2.0.0');
  check('Cache stats present', health.data.cache !== undefined);
  check('Status healthy', health.data.status === 'healthy');

  // 2. Dashboard
  console.log('\n🖥️ 2. Dashboard HTML (no auth required)');
  const dash = await req('GET', '/dashboard');
  check('Status 200', dash.status === 200);
  check('Contains HTML', typeof dash.data === 'string' && dash.data.includes('<!DOCTYPE html>'));
  check('Contains Lead Prospector', typeof dash.data === 'string' && dash.data.includes('Lead'));

  // 3. Auth
  console.log('\n🔒 3. Authentication Tests');
  const noAuth = await req('GET', '/api/leads');
  check('No token returns 401', noAuth.status === 401);

  const badToken = await req('GET', '/api/leads', null, 'invalid_token');
  check('Bad token returns 403', badToken.status === 403);

  const goodAuth = await req('GET', '/api/leads', null, adminToken);
  check('Valid token returns 200', goodAuth.status === 200);

  // 4. CRUD
  console.log('\n📝 4. Lead CRUD Operations');
  const lead1 = await req('POST', '/api/leads', {
    name: 'Test HVAC Corp', company: 'Test HVAC Corp', city: 'Miami',
    phone: '(305) 555-9999', source: 'validation_test'
  }, agentToken);
  check('Create lead returns 201', lead1.status === 201);
  check('Lead has ID', lead1.data.id !== undefined);
  const lead1Id = lead1.data.id;

  const dup = await req('POST', '/api/leads', {
    name: 'Test HVAC Corp', company: 'Test HVAC Corp', city: 'Miami', source: 'test2'
  }, agentToken);
  check('Duplicate detected', dup.data._duplicate === true || (dup.data.message && dup.data.message.includes('dedup')));

  const getLead = await req('GET', '/api/leads/' + lead1Id, null, agentToken);
  check('Get lead by ID returns 200', getLead.status === 200);
  check('Correct company name', getLead.data.company === 'Test HVAC Corp');

  const update = await req('PATCH', '/api/leads/' + lead1Id, { role: 'CEO', email: 'ceo@testhvac.com' }, agentToken);
  check('Update lead returns 200', update.status === 200);

  const list = await req('GET', '/api/leads', null, agentToken);
  check('List leads returns 200', list.status === 200);
  check('Has count field', list.data.count !== undefined);

  // 5. Enrichment
  console.log('\n🌐 5. Enrichment System');
  const enrichment = await req('POST', '/api/leads/' + lead1Id + '/enrichments', {
    email_found: 'info@testhvac.com',
    phone_found: '(305) 555-9999',
    website: 'https://testhvac.com',
    instagram_url: 'https://instagram.com/testhvac',
    facebook_url: 'https://facebook.com/testhvac',
    services_offered: ['AC Repair', 'Installation'],
    tech_stack: ['WordPress', 'Google Analytics'],
    digital_maturity_score: 72,
    confidence_score: 0.9
  }, agentToken);
  check('Add enrichment returns 201', enrichment.status === 201);

  const leadWithEnr = await req('GET', '/api/leads/' + lead1Id, null, agentToken);
  check('Lead has enrichments array', leadWithEnr.data.enrichments && leadWithEnr.data.enrichments.length > 0);

  // 6. Reports
  console.log('\n📊 6. Reports & Analytics');
  const pipeline = await req('GET', '/api/reports/pipeline', null, agentToken);
  check('Pipeline report returns 200', pipeline.status === 200);
  check('Has total_leads', pipeline.data.total_leads !== undefined);
  check('Has leads_by_status', pipeline.data.leads_by_status !== undefined);

  const activity = await req('GET', '/api/reports/activity?limit=5', null, agentToken);
  check('Activity log returns 200', activity.status === 200);
  check('Has entries array', Array.isArray(activity.data.entries));

  // 7. Cache
  console.log('\n⚡ 7. Cache System');
  const cacheStats = await req('GET', '/api/cache/stats', null, agentToken);
  check('Cache stats returns 200', cacheStats.status === 200);
  check('Has hitRate', cacheStats.data.hitRate !== undefined);

  const cachedCall = await req('GET', '/api/reports/pipeline', null, agentToken);
  check('Second call is cache HIT', cachedCall.headers['x-cache'] === 'HIT');

  // 8. MCP
  console.log('\n🤖 8. MCP Protocol');
  const mcpTools = await req('POST', '/mcp', { method: 'tools_list' }, agentToken);
  check('MCP tools_list returns 200', mcpTools.status === 200);
  check('Has tools array', mcpTools.data.result && mcpTools.data.result.tools && mcpTools.data.result.tools.length > 0);

  const mcpSearch = await req('POST', '/mcp', { method: 'leads_search', params: { limit: 5 } }, agentToken);
  check('MCP leads_search returns 200', mcpSearch.status === 200);
  check('MCP returns count', mcpSearch.data.result && mcpSearch.data.result.count !== undefined);

  const mcpReport = await req('POST', '/mcp', { method: 'pipeline_report' }, agentToken);
  check('MCP pipeline_report returns 200', mcpReport.status === 200);

  const mcpBad = await req('POST', '/mcp', { method: 'unknown_method' }, agentToken);
  check('MCP unknown method returns 400', mcpBad.status === 400);

  // 9. Token Management
  console.log('\n🔑 9. Token Management');
  const tokenList = await req('GET', '/api/tokens', null, adminToken);
  check('Admin can list tokens', tokenList.status === 200);

  const readOnlyDeny = await req('GET', '/api/tokens', null, agentToken);
  check('Non-admin denied from tokens', readOnlyDeny.status === 403);

  // 10. Security Headers
  console.log('\n🛡️ 10. Security Headers');
  check('X-Content-Type-Options nosniff', health.headers['x-content-type-options'] === 'nosniff');
  check('X-Frame-Options present', health.headers['x-frame-options'] !== undefined);
  check('X-XSS-Protection or CSP', health.headers['x-xss-protection'] !== undefined || health.headers['content-security-policy'] !== undefined);

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('\n📊 TEST RESULTS:');
  console.log('  ✅ Passed: ' + passed);
  console.log('  ❌ Failed: ' + failed);
  console.log('  📈 Total:  ' + (passed + failed));
  console.log('  🎯 Rate:   ' + ((passed / (passed + failed)) * 100).toFixed(1) + '%');

  if (failed === 0) {
    console.log('\n🎉 ALL TESTS PASSED! API v2.0 is production-ready.');
  } else {
    console.log('\n⚠️ Some tests failed. Review above for details.');
  }
}

runTests().catch(err => { console.error('Fatal:', err); process.exit(1); });