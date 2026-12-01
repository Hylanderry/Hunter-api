/**
 * Teste de carga para Lead Prospector API
 * Simula múltiplas requisições concorrentes para validar performance
 */
const http = require('http');

const BASE_URL = 'http://127.0.0.1:3000';
const CONCURRENT_REQUESTS = 50;
const TOTAL_REQUESTS = 200;

const ENDPOINTS = [
 { method: 'GET', path: '/health' },
 { method: 'GET', path: '/api/leads' },
 { method: 'GET', path: '/api/reports/pipeline' },
 { method: 'POST', path: '/api/leads', body: { name: 'Test User', company: `Test Company ${Date.now()}`, city: 'São Paulo', source: 'manual' } },
 { method: 'GET', path: '/api/reports/activity?limit=10' }
];

let completed = 0;
let errors = 0;
const responseTimes = [];

function makeRequest(endpoint) {
 return new Promise((resolve, reject) => {
 const startTime = Date.now();
 const url = new URL(endpoint.path, BASE_URL);

 const options = {
 hostname: url.hostname,
 port: url.port,
 path: url.pathname + url.search,
 method: endpoint.method,
 headers: { 'Content-Type': 'application/json' }
 };

 const req = http.request(options, (res) => {
 let data = '';
 res.on('data', chunk => data += chunk);
 res.on('end', () => {
 const responseTime = Date.now() - startTime;
 responseTimes.push(responseTime);
 completed++;

 if (res.statusCode >= 400) {
 errors++;
 }

 if (completed % 20 === 0) {
 console.log(`Progresso: ${completed}/${TOTAL_REQUESTS} | Erros: ${errors} | Avg: ${Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)}ms`);
 }

 resolve({ statusCode: res.statusCode, responseTime });
 });
 });

 req.on('error', (err) => {
 errors++;
 completed++;
 console.error(`Erro na requisição: ${err.message}`);
 reject(err);
 });

 if (endpoint.body) {
 req.write(JSON.stringify(endpoint.body));
 }

 req.end();
 });
}

async function runLoadTest() {
 console.log(`\n🚀 Iniciando teste de carga...`);
 console.log(`📊 ${TOTAL_REQUESTS} requisições totais, ${CONCURRENT_REQUESTS} concorrentes\n`);

 const startTime = Date.now();
 const promises = [];

 for (let i = 0; i < TOTAL_REQUESTS; i++) {
 const endpoint = ENDPOINTS[i % ENDPOINTS.length];
 promises.push(makeRequest(endpoint));

 // Controlar concorrência
 if (promises.length >= CONCURRENT_REQUESTS) {
 await Promise.all(promises.splice(0, CONCURRENT_REQUESTS));
 }
 }

 // Aguardar requisições restantes
 if (promises.length > 0) {
 await Promise.all(promises);
 }

 const totalTime = Date.now() - startTime;
 const avgResponseTime = Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length);
 const minResponseTime = Math.min(...responseTimes);
 const maxResponseTime = Math.max(...responseTimes);
 const requestsPerSecond = Math.round((TOTAL_REQUESTS / totalTime) * 1000);

 console.log(`\n✅ Teste concluído!\n`);
 console.log(`📈 Resultados:`);
 console.log(` Total de requisições: ${TOTAL_REQUESTS}`);
 console.log(` Requisições bem-sucedidas: ${TOTAL_REQUESTS - errors}`);
 console.log(` Erros: ${errors}`);
 console.log(` Tempo total: ${totalTime}ms`);
 console.log(` Requests/segundo: ${requestsPerSecond}`);
 console.log(`\n⏱️ Tempos de resposta:`);
 console.log(` Média: ${avgResponseTime}ms`);
 console.log(` Mínima: ${minResponseTime}ms`);
 console.log(` Máxima: ${maxResponseTime}ms`);

 if (errors === 0 && avgResponseTime < 100) {
 console.log(`\n🎉 API passou no teste de carga! Performance excelente.`);
 } else if (errors < 5 && avgResponseTime < 500) {
 console.log(`\n👍 API funcional. Performance aceitável para uso local.`);
 } else {
 console.log(`\n⚠️ API precisa de otimização. Verifique os logs.`);
 }
}

runLoadTest().catch(console.error);