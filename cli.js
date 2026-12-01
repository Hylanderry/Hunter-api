#!/usr/bin/env node
/**
 * Lead Prospector CLI - Terminal Interface
 * Gerencie leads, scraping, validação e exportação via terminal
 */

const readline = require('readline');
const fs = require('fs');
const path = require('path');
const http = require('http');

// === CONFIGURAÇÃO ===
const CONFIG_FILE = path.join(__dirname, 'data', 'cli_config.json');
const DEFAULT_CONFIG = {
  apiUrl: 'http://127.0.0.1:3000',
  token: '',
  outputFolder: path.join(__dirname, 'exports'),
  preferredModel: 'gpt-4o',
  autoStart: false
};

let config = { ...DEFAULT_CONFIG };

// === UTILITÁRIOS ===
function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const data = fs.readFileSync(CONFIG_FILE, 'utf8');
      config = { ...DEFAULT_CONFIG, ...JSON.parse(data) };
    }
  } catch (err) {
    console.error('Erro ao carregar config:', err.message);
  }
}

function saveConfig() {
  try {
    const dir = path.dirname(CONFIG_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf8');
  } catch (err) {
    console.error('Erro ao salvar config:', err.message);
  }
}

function apiRequest(method, endpoint, data = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(endpoint, config.apiUrl);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.token}`
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (e) {
          resolve({ error: 'Invalid JSON response', raw: body });
        }
      });
    });

    req.on('error', reject);

    if (data && (method === 'POST' || method === 'PATCH')) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

function clearScreen() {
  console.clear();
}

function printHeader(title) {
  console.log('\n' + '='.repeat(60));
  console.log(`  ${title}`);
  console.log('='.repeat(60) + '\n');
}

function printMenu(options) {
  options.forEach((opt, i) => {
    console.log(`  ${i + 1}. ${opt}`);
  });
  console.log('  0. Voltar\n');
}

// === READLINE INTERFACE ===
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function ask(question) {
  return new Promise(resolve => {
    rl.question(question, answer => resolve(answer.trim()));
  });
}

// === MENUS ===
async function mainMenu() {
  while (true) {
    clearScreen();
    printHeader('🎯 Lead Prospector CLI');

    console.log(`  API: ${config.apiUrl}`);
    console.log(`  Token: ${config.token ? '✓ Configurado' : '✗ Não configurado'}`);
    console.log(`  Pasta: ${config.outputFolder}\n`);

    printMenu([
      '📋 Gerenciar Leads',
      '🔍 Scraping Headless',
      '✉️  Validação de Email',
      '📤 Exportar Dados',
      '📊 Relatórios',
      '⚙️  Configurações',
      '🤖 MCP - Model Context Protocol',
      '🔧 Verificações do Sistema'
    ]);

    const choice = await ask('  Escolha: ');

    switch (choice) {
      case '1': await leadsMenu(); break;
      case '2': await scrapingMenu(); break;
      case '3': await emailValidationMenu(); break;
      case '4': await exportMenu(); break;
      case '5': await reportsMenu(); break;
      case '6': await settingsMenu(); break;
      case '7': await mcpMenu(); break;
      case '8': await systemChecksMenu(); break;
      case '0': return;
      default: console.log('  Opção inválida!');
    }
  }
}

async function leadsMenu() {
  while (true) {
    clearScreen();
    printHeader('📋 Gerenciar Leads');

    printMenu([
      'Listar todos os leads',
      'Buscar leads por status',
      'Buscar leads por cidade',
      'Criar novo lead',
      'Ver detalhes de um lead',
      'Atualizar lead',
      'Deletar lead'
    ]);

    const choice = await ask('  Escolha: ');

    switch (choice) {
      case '1':
        const allLeads = await apiRequest('GET', '/api/leads');
        console.log('\n  Total:', allLeads.length || 0, 'leads\n');
        if (Array.isArray(allLeads)) {
          allLeads.slice(0, 10).forEach((lead, i) => {
            console.log(`  ${i + 1}. ${lead.company} - ${lead.email || 'Sem email'} (${lead.status})`);
          });
        }
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '2':
        const status = await ask('  Status (new/enriched/converted): ');
        const statusLeads = await apiRequest('GET', `/api/leads?status=${status}`);
        console.log('\n  Encontrados:', Array.isArray(statusLeads) ? statusLeads.length : 0, 'leads\n');
        if (Array.isArray(statusLeads)) {
          statusLeads.slice(0, 10).forEach((lead, i) => {
            console.log(`  ${i + 1}. ${lead.company} - ${lead.email || 'Sem email'}`);
          });
        }
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '3':
        const city = await ask('  Cidade: ');
        const cityLeads = await apiRequest('GET', `/api/leads?city=${encodeURIComponent(city)}`);
        console.log('\n  Encontrados:', Array.isArray(cityLeads) ? cityLeads.length : 0, 'leads\n');
        if (Array.isArray(cityLeads)) {
          cityLeads.slice(0, 10).forEach((lead, i) => {
            console.log(`  ${i + 1}. ${lead.company} - ${lead.city}`);
          });
        }
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '4':
        console.log('\n  Criar novo lead:');
        const newLead = {
          company: await ask('  Empresa: '),
          name: await ask('  Nome do contato: '),
          email: await ask('  Email: '),
          phone: await ask('  Telefone: '),
          city: await ask('  Cidade: '),
          website: await ask('  Website: ')
        };
        const created = await apiRequest('POST', '/api/leads', newLead);
        console.log('\n  ✓ Lead criado:', created.id);
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '5':
        const leadId = await ask('  ID do lead: ');
        const leadDetail = await apiRequest('GET', `/api/leads/${leadId}`);
        if (leadDetail.error) {
          console.log('\n  ✗ Erro:', leadDetail.error);
        } else {
          console.log('\n  Detalhes do Lead:');
          console.log(JSON.stringify(leadDetail, null, 2));
        }
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '6':
        const updateId = await ask('  ID do lead: ');
        console.log('  Campos para atualizar (deixe em branco para pular):');
        const updates = {};
        const statusUpdate = await ask('  Status: ');
        if (statusUpdate) updates.status = statusUpdate;
        const notesUpdate = await ask('  Notas: ');
        if (notesUpdate) updates.notes = notesUpdate;

        if (Object.keys(updates).length > 0) {
          const updated = await apiRequest('PATCH', `/api/leads/${updateId}`, updates);
          console.log('\n  ✓ Lead atualizado');
        } else {
          console.log('\n  Nenhuma atualização feita');
        }
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '7':
        const deleteId = await ask('  ID do lead para deletar: ');
        const confirm = await ask('  Tem certeza? (s/n): ');
        if (confirm.toLowerCase() === 's') {
          await apiRequest('DELETE', `/api/leads/${deleteId}`);
          console.log('\n  ✓ Lead deletado');
        }
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '0': return;
      default: console.log('  Opção inválida!');
    }
  }
}

async function scrapingMenu() {
  while (true) {
    clearScreen();
    printHeader('🔍 Scraping Headless');

    printMenu([
      'Iniciar scraping',
      'Ver status do scraping',
      'Enriquecer site específico',
      'Fechar browser (cleanup)'
    ]);

    const choice = await ask('  Escolha: ');

    switch (choice) {
      case '1':
        console.log('\n  Configurar scraping:');
        const query = await ask('  Query de busca (ex: "advogados em Miami"): ');
        const maxResults = await ask('  Máximo de resultados (padrão 50): ');
        const enrichWebsites = await ask('  Enriquecer websites encontrados? (s/n): ');

        const scrapeResult = await apiRequest('POST', '/api/scrape/run', {
          query,
          maxResults: parseInt(maxResults) || 50,
          enrichWebsites: enrichWebsites.toLowerCase() === 's'
        });

        console.log('\n  ✓ Scraping iniciado');
        console.log('  Leads encontrados:', scrapeResult.leads_found || 0);
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '2':
        const status = await apiRequest('GET', '/api/scrape/status');
        console.log('\n  Status do Scraping:');
        console.log(JSON.stringify(status, null, 2));
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '3':
        const url = await ask('  URL do site para enriquecer: ');
        const enrichResult = await apiRequest('POST', '/api/scrape/enrich', { url });
        console.log('\n  Resultado do enriquecimento:');
        console.log(JSON.stringify(enrichResult, null, 2));
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '4':
        await apiRequest('POST', '/api/scrape/cleanup');
        console.log('\n  ✓ Browser fechado');
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '0': return;
      default: console.log('  Opção inválida!');
    }
  }
}

async function emailValidationMenu() {
  while (true) {
    clearScreen();
    printHeader('✉️  Validação de Email');

    printMenu([
      'Validar email único',
      'Validar lote de emails',
      'Ver domínios descartáveis bloqueados'
    ]);

    const choice = await ask('  Escolha: ');

    switch (choice) {
      case '1':
        const email = await ask('  Email para validar: ');
        const checkSmtp = await ask('  Verificar SMTP? (s/n): ');
        const result = await apiRequest('POST', '/api/validate-email', {
          email,
          checkSmtp: checkSmtp.toLowerCase() === 's'
        });
        console.log('\n  Resultado:');
        console.log(JSON.stringify(result, null, 2));
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '2':
        console.log('  Digite emails (um por linha, linha vazia para terminar):');
        const emails = [];
        while (true) {
          const line = await ask('  > ');
          if (!line) break;
          emails.push(line);
        }
        const batchResult = await apiRequest('POST', '/api/validate-emails', { emails });
        console.log('\n  Resultados:');
        console.log(JSON.stringify(batchResult, null, 2));
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '3':
        const domains = await apiRequest('GET', '/api/validate-email/disposable-domains');
        console.log('\n  Domínios bloqueados:', domains.count || 0);
        if (Array.isArray(domains.domains)) {
          console.log('  Primeiros 20:');
          domains.domains.slice(0, 20).forEach(d => console.log(`    - ${d}`));
        }
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '0': return;
      default: console.log('  Opção inválida!');
    }
  }
}

async function exportMenu() {
  while (true) {
    clearScreen();
    printHeader('📤 Exportar Dados');

    console.log(`  Pasta de saída: ${config.outputFolder}\n`);

    printMenu([
      'Ver templates disponíveis',
      'Exportar JSON',
      'Exportar CSV',
      'Exportar SQL (MySQL)',
      'Exportar SQL (PostgreSQL)',
      'Exportar XLSX (Excel)',
      'Alterar pasta de saída'
    ]);

    const choice = await ask('  Escolha: ');

    switch (choice) {
      case '1':
        const templates = await apiRequest('GET', '/api/export/templates');
        console.log('\n  Templates disponíveis:');
        if (Array.isArray(templates.templates)) {
          templates.templates.forEach(t => {
            console.log(`    - ${t.id}: ${t.name} (${t.columns_count} colunas)`);
            console.log(`      ${t.description}`);
          });
        }
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '2':
      case '3':
      case '4':
      case '5':
      case '6':
        const format = ['json', 'csv', 'sql', 'sql', 'xlsx'][parseInt(choice) - 2];
        const template = await ask('  Template (full/outreach/crm/enrichment/minimal): ') || 'full';
        const statusFilter = await ask('  Filtrar por status (deixe em branco para todos): ');

        let url = `/api/export/${format}?template=${template}`;
        if (statusFilter) url += `&status=${statusFilter}`;
        if (format === 'sql') {
          const dialect = choice === '4' ? 'mysql' : 'postgresql';
          const tableName = await ask('  Nome da tabela (padrão leads): ') || 'leads';
          url += `&dialect=${dialect}&tableName=${tableName}`;
        }

        console.log('\n  Exportando...');
        const exportResult = await apiRequest('GET', url);

        if (exportResult.error) {
          console.log('  ✗ Erro:', exportResult.error);
        } else {
          if (!fs.existsSync(config.outputFolder)) {
            fs.mkdirSync(config.outputFolder, { recursive: true });
          }

          const filename = `${format}_export_${new Date().toISOString().slice(0, 10)}.${format === 'sql' ? 'sql' : format}`;
          const filepath = path.join(config.outputFolder, filename);

          const data = typeof exportResult === 'string' ? exportResult : JSON.stringify(exportResult, null, 2);
          fs.writeFileSync(filepath, data, 'utf8');

          console.log(`  ✓ Exportado para: ${filepath}`);
        }
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '7':
        const newFolder = await ask('  Nova pasta de saída: ');
        if (newFolder) {
          config.outputFolder = path.resolve(newFolder);
          saveConfig();
          console.log('\n  ✓ Pasta atualizada');
        }
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '0': return;
      default: console.log('  Opção inválida!');
    }
  }
}

async function reportsMenu() {
  while (true) {
    clearScreen();
    printHeader('📊 Relatórios');

    printMenu([
      'Pipeline completo',
      'Log de atividades',
      'Breakdown por fonte'
    ]);

    const choice = await ask('  Escolha: ');

    switch (choice) {
      case '1':
        const pipeline = await apiRequest('GET', '/api/reports/pipeline');
        console.log('\n  Pipeline Report:');
        console.log(JSON.stringify(pipeline, null, 2));
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '2':
        const limit = await ask('  Quantas entradas? (padrão 50): ');
        const activity = await apiRequest('GET', `/api/reports/activity?limit=${limit || 50}`);
        console.log('\n  Log de Atividades:');
        console.log(JSON.stringify(activity, null, 2));
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '3':
        const sources = await apiRequest('GET', '/api/reports/sources');
        console.log('\n  Breakdown por Fonte:');
        console.log(JSON.stringify(sources, null, 2));
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '0': return;
      default: console.log('  Opção inválida!');
    }
  }
}

async function settingsMenu() {
  while (true) {
    clearScreen();
    printHeader('⚙️  Configurações');

    console.log(`  API URL: ${config.apiUrl}`);
    console.log(`  Token: ${config.token ? '✓ Configurado' : '✗ Não configurado'}`);
    console.log(`  Pasta de saída: ${config.outputFolder}`);
    console.log(`  Modelo preferido: ${config.preferredModel}\n`);

    printMenu([
      'Configurar API URL',
      'Configurar Token',
      'Configurar pasta de saída',
      'Escolher modelo de linguagem',
      'Ver tokens disponíveis na API',
      'Criar novo token',
      'Limpar cache'
    ]);

    const choice = await ask('  Escolha: ');

    switch (choice) {
      case '1':
        const url = await ask('  URL da API: ');
        if (url) {
          config.apiUrl = url;
          saveConfig();
          console.log('\n  ✓ URL atualizada');
        }
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '2':
        const token = await ask('  Token: ');
        if (token) {
          config.token = token;
          saveConfig();
          console.log('\n  ✓ Token configurado');
        }
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '3':
        const folder = await ask('  Pasta de saída: ');
        if (folder) {
          config.outputFolder = path.resolve(folder);
          saveConfig();
          console.log('\n  ✓ Pasta atualizada');
        }
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '4':
        console.log('\n  Modelos disponíveis:');
        console.log('    1. gpt-4o');
        console.log('    2. gpt-4o-mini (recomendado)');
        console.log('    3. llama-3.1-70b');
        const modelChoice = await ask('  Escolha (1-3): ');
        const models = ['gpt-4o', 'gpt-4o-mini', 'llama-3.1-70b'];
        if (modelChoice >= '1' && modelChoice <= '3') {
          config.preferredModel = models[parseInt(modelChoice) - 1];
          saveConfig();
          console.log('\n  ✓ Modelo atualizado para:', config.preferredModel);
        }
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '5':
        const tokens = await apiRequest('GET', '/api/tokens');
        console.log('\n  Tokens disponíveis:');
        console.log(JSON.stringify(tokens, null, 2));
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '6':
        console.log('\n  Criar novo token:');
        const name = await ask('  Nome: ');
        const role = await ask('  Role (admin/agent/viewer): ');
        const newToken = await apiRequest('POST', '/api/tokens', { name, role });
        console.log('\n  ✓ Token criado:');
        console.log(JSON.stringify(newToken, null, 2));
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '7':
        await apiRequest('POST', '/api/cache/clear');
        console.log('\n  ✓ Cache limpo');
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '0': return;
      default: console.log('  Opção inválida!');
    }
  }
}

async function mcpMenu() {
  while (true) {
    clearScreen();
    printHeader('🤖 MCP - Model Context Protocol');

    printMenu([
      'Listar ferramentas MCP disponíveis',
      'Testar leads_search',
      'Testar leads_create',
      'Testar pipeline_report',
      'Ver documentação de integração'
    ]);

    const choice = await ask('  Escolha: ');

    switch (choice) {
      case '1':
        const tools = await apiRequest('POST', '/mcp', { method: 'tools_list' });
        console.log('\n  Ferramentas MCP:');
        console.log(JSON.stringify(tools, null, 2));
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '2':
        const limit = await ask('  Limite de resultados (padrão 10): ');
        const searchResult = await apiRequest('POST', '/mcp', {
          method: 'leads_search',
          params: { limit: parseInt(limit) || 10 }
        });
        console.log('\n  Resultado:');
        console.log(JSON.stringify(searchResult, null, 2));
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '3':
        console.log('\n  Criar lead via MCP:');
        const leadData = {
          company: await ask('  Empresa: '),
          email: await ask('  Email: '),
          city: await ask('  Cidade: ')
        };
        const createResult = await apiRequest('POST', '/mcp', {
          method: 'leads_create',
          params: leadData
        });
        console.log('\n  Resultado:');
        console.log(JSON.stringify(createResult, null, 2));
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '4':
        const report = await apiRequest('POST', '/mcp', {
          method: 'pipeline_report'
        });
        console.log('\n  Pipeline Report:');
        console.log(JSON.stringify(report, null, 2));
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '5':
        console.log('\n  📖 Documentação de Integração MCP\n');
        console.log('  Endpoint: POST /mcp');
        console.log('  Auth: Bearer token\n');
        console.log('  Métodos disponíveis:');
        console.log('    - tools_list: Lista todas as ferramentas');
        console.log('    - leads_search: Busca leads com filtros');
        console.log('    - leads_create: Cria novo lead');
        console.log('    - leads_get: Obtém detalhes de um lead');
        console.log('    - enrichment_add: Adiciona enriquecimento');
        console.log('    - pipeline_report: Relatório completo\n');
        console.log('  Exemplo de uso com agente IA:');
        console.log('    curl -X POST http://127.0.0.1:3000/mcp \\');
        console.log('      -H "Authorization: Bearer SEU_TOKEN" \\');
        console.log('      -H "Content-Type: application/json" \\');
        console.log('      -d \'{"method":"leads_search","params":{"limit":10}}\'');
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '0': return;
      default: console.log('  Opção inválida!');
    }
  }
}

async function systemChecksMenu() {
  while (true) {
    clearScreen();
    printHeader('🔧 Verificações do Sistema');

    printMenu([
      'Health check da API',
      'Stats do cache',
      'Validação de email - teste completo',
      'Verificar estrutura de dados',
      'Testar todos os endpoints',
      'Verificar permissões de arquivo',
      'Validar configuração MCP',
      'Relatório de integridade completo'
    ]);

    const choice = await ask('  Escolha: ');

    switch (choice) {
      case '1':
        const health = await apiRequest('GET', '/health');
        console.log('\n  Health Check:');
        console.log(JSON.stringify(health, null, 2));
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '2':
        const cacheStats = await apiRequest('GET', '/api/cache/stats');
        console.log('\n  Cache Stats:');
        console.log(JSON.stringify(cacheStats, null, 2));
        await ask('\n  Pressione Enter para continuar...');
        break;

      case '3':
        console.log('\n  Teste completo de validação de email:');
        const testEmail = await ask('  Email para testar: ') || 'test@example.com';

        console.log('\n  1. Verificando sintaxe...');
        const syntaxCheck = await apiRequest('POST', '/api/validate-email', {
          email: testEmail,
          checkSmtp: false
        });
        console.log('  Resultado:', JSON.stringify(syntaxCheck, null, 2));

        console.log('\n  2. Verificando SMTP...');
        const smtpCheck = await apiRequest('POST', '/api/validate-email', {
          email: testEmail,
          checkSmtp: true
        });
        console.log('  Resultado:', JSON.stringify(smtpCheck, null, 2));

        await ask('\n  Pressione Enter para continuar...');
        break;

      case '4':
        console.log('\n  Verificando estrutura de dados...');
        const dataDir = path.join(__dirname, 'data');
        const files = ['leads.json', 'enrichments.json', 'outreach_drafts.json', 'activity_log.json'];

        console.log('\n  Diretório de dados:', dataDir);
        console.log('  Status dos arquivos:\n');

        files.forEach(file => {
          const filepath = path.join(dataDir, file);
          if (fs.existsSync(filepath)) {
            const stats = fs.statSync(filepath);
            const content = fs.readFileSync(filepath, 'utf8');
            const records = JSON.parse(content);
            console.log(`  ✓ ${file}`);
            console.log(`    Tamanho: ${stats.size} bytes`);
            console.log(`    Registros: ${Array.isArray(records) ? records.length : 0}`);
          } else {
            console.log(`  ✗ ${file} - Não encontrado`);
          }
        });

        await ask('\n  Pressione Enter para continuar...');
        break;

      case '5':
        console.log('\n  Testando todos os endpoints...\n');

        const endpoints = [
          { method: 'GET', path: '/health', desc: 'Health check' },
          { method: 'GET', path: '/', desc: 'Root info' },
          { method: 'GET', path: '/api/leads', desc: 'Listar leads' },
          { method: 'GET', path: '/api/reports/pipeline', desc: 'Pipeline report' },
          { method: 'GET', path: '/api/cache/stats', desc: 'Cache stats' },
          { method: 'GET', path: '/api/validate-email/disposable-domains', desc: 'Domínios descartáveis' },
          { method: 'GET', path: '/api/export/templates', desc: 'Templates de export' },
          { method: 'GET', path: '/api/scrape/status', desc: 'Status do scraper' }
        ];

        for (const ep of endpoints) {
          try {
            const result = await apiRequest(ep.method, ep.path);
            const status = result.error ? '✗' : '✓';
            console.log(`  ${status} ${ep.desc} (${ep.path})`);
          } catch (err) {
            console.log(`  ✗ ${ep.desc} - Erro: ${err.message}`);
          }
        }

        await ask('\n  Pressione Enter para continuar...');
        break;

      case '6':
        console.log('\n  Verificando permissões de arquivo...\n');

        const checkPaths = [
          { path: path.join(__dirname, 'data'), type: 'dir', desc: 'Diretório data' },
          { path: path.join(__dirname, 'data', 'leads.json'), type: 'file', desc: 'Leads DB' },
          { path: path.join(__dirname, 'data', 'api_tokens.json'), type: 'file', desc: 'Tokens DB' },
          { path: config.outputFolder, type: 'dir', desc: 'Pasta de exportação' }
        ];

        checkPaths.forEach(item => {
          try {
            if (fs.existsSync(item.path)) {
              const stats = fs.statSync(item.path);
              const writable = (stats.mode & 0o200) !== 0;
              console.log(`  ${writable ? '✓' : '✗'} ${item.desc}`);
              console.log(`    Path: ${item.path}`);
              console.log(`    Permissões: ${stats.mode.toString(8)}`);
            } else {
              console.log(`  ? ${item.desc} - Não existe (será criado)`);
            }
          } catch (err) {
            console.log(`  ✗ ${item.desc} - Erro: ${err.message}`);
          }
        });

        await ask('\n  Pressione Enter para continuar...');
        break;

      case '7':
        console.log('\n  Validando configuração MCP...\n');

        try {
          const toolsList = await apiRequest('POST', '/mcp', { method: 'tools_list' });
          if (toolsList.result && toolsList.result.tools) {
            console.log('  ✓ MCP endpoint acessível');
            console.log(`  ✓ ${toolsList.result.tools.length} ferramentas disponíveis`);
            toolsList.result.tools.forEach(tool => {
              console.log(`    - ${tool.name}: ${tool.description}`);
            });
          } else {
            console.log('  ✗ Resposta MCP inválida');
          }
        } catch (err) {
          console.log('  ✗ Erro ao conectar MCP:', err.message);
        }

        await ask('\n  Pressione Enter para continuar...');
        break;

      case '8':
        console.log('\n  📊 Relatório de Integridade Completo\n');
        console.log('  '.repeat(30));

        // Health check
        const healthReport = await apiRequest('GET', '/health');
        console.log('  Status da API:', healthReport.status || 'unknown');
        console.log('  Uptime:', healthReport.uptime, 'segundos');
        console.log('  Leads no DB:', healthReport.leads_in_db);
        console.log('  Versão:', healthReport.version);

        // Cache
        const cache = await apiRequest('GET', '/api/cache/stats');
        console.log('\n  Cache:');
        console.log('    Tamanho:', cache.size || 0);
        console.log('    Hits:', cache.hits || 0);
        console.log('    Misses:', cache.misses || 0);

        // Arquivos de dados
        console.log('\n  Arquivos de dados:');
        const dataFiles = ['leads.json', 'enrichments.json', 'outreach_drafts.json', 'activity_log.json'];
        dataFiles.forEach(file => {
          const filepath = path.join(__dirname, 'data', file);
          if (fs.existsSync(filepath)) {
            const content = JSON.parse(fs.readFileSync(filepath, 'utf8'));
            console.log(`    ✓ ${file}: ${Array.isArray(content) ? content.length : 0} registros`);
          } else {
            console.log(`    ✗ ${file}: não encontrado`);
          }
        });

        // Configuração
        console.log('\n  Configuração CLI:');
        console.log('    API URL:', config.apiUrl);
        console.log('    Token:', config.token ? 'Configurado' : 'Não configurado');
        console.log('    Pasta:', config.outputFolder);
        console.log('    Modelo:', config.preferredModel);

        await ask('\n  Pressione Enter para continuar...');
        break;

      case '0': return;
      default: console.log('  Opção inválida!');
    }
  }
}

// === INICIALIZAÇÃO ===
async function main() {
  loadConfig();

  // Verificar se token existe
  if (!config.token) {
    clearScreen();
    printHeader('🎯 Lead Prospector CLI - Primeira Execução');

    console.log('  Bem-vindo ao Lead Prospector CLI!\n');
    console.log('  Antes de começar, precisamos configurar o acesso à API.\n');

    const apiUrl = await ask('  URL da API (padrão http://127.0.0.1:3000): ');
    if (apiUrl) config.apiUrl = apiUrl;

    const token = await ask('  Token de autenticação: ');
    if (token) config.token = token;

    const folder = await ask('  Pasta de exportação (padrão ./exports): ');
    if (folder) config.outputFolder = path.resolve(folder);

    saveConfig();
    console.log('\n  ✓ Configuração salva!\n');
  }

  await mainMenu();

  console.log('\n  Até logo! 👋\n');
  rl.close();
  process.exit(0);
}

// Executar
main().catch(err => {
  console.error('\n  ✗ Erro fatal:', err.message);
  process.exit(1);
});