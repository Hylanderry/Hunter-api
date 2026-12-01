# 🎯 Lead Prospector API

API auto-hospedada para prospecção de leads com scraping headless, dedup automático, validação de email local e MCP para IAs. Zero dependências externas para validação. Zero janelas visíveis no scraping.

## ✨ Features

- **API REST** completa com CRUD de leads, enrichments e relatórios
- **Scraping Headless** embutido (Puppeteer) — zero janelas, zero abas, 100% background
- **Dedup Automático** multi-chave (email, phone, company+city, website)
- **Validação de Email** 100% local via DNS MX + SMTP — sem APIs externas
- **Cache em Memória** com TTL e headers X-Cache HIT/MISS
- **Auth por Bearer Token** com roles (admin, agent, viewer)
- **MCP Endpoint** para integração direta com agentes IA
- **Export Multi-formato** — JSON, CSV, SQL (MySQL/PostgreSQL), XLSX com templates selecionáveis
- **Rate Limiting** + Helmet security headers
- **493 domínios descartáveis** bloqueados localmente

## 🚀 Quick Start

```bash
git clone https://github.com/Hylanderry/lead-prospector-api.git
cd lead-prospector-api
npm install
npm start
```

Acesse:
- **API Info:** http://127.0.0.1:3000
- **Health Check:** http://127.0.0.1:3000/health

Os tokens são gerados automaticamente na primeira execução e salvos em `data/api_tokens.json`.

## 🔑 Autenticação

Todas as rotas `/api/*` requerem header `Authorization: Bearer <token>`.

Tokens são gerados automaticamente no primeiro boot:
- **Admin** — permissões completas (read, write, delete, config, export)
- **Agent** — para IAs e automações (read, write, export)
- **Viewer** — somente leitura

Veja seus tokens diretamente em `data/api_tokens.json`.

## 📡 Endpoints

### Público (sem auth)
| Method | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/` | Info da API + lista de endpoints |
| GET | `/health` | Health check + métricas + cache stats |

### Leads (Bearer token)
| Method | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/leads` | Listar leads (?status=&source=&city=&limit=) |
| GET | `/api/leads/:id` | Detalhe do lead + enrichments |
| POST | `/api/leads` | Criar lead (auto-dedup multi-chave) |
| PATCH | `/api/leads/:id` | Atualizar campos |
| DELETE | `/api/leads/:id` | Deletar lead (admin only) |
| POST | `/api/leads/:id/enrichments` | Adicionar enrichment |

### Scraping Headless (Bearer token)
| Method | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/api/scrape/run` | Disparar scraping `{query, maxResults, enrichWebsites}` |
| GET | `/api/scrape/status` | Status + último relatório |
| POST | `/api/scrape/enrich` | Enriquecer site único |
| POST | `/api/scrape/cleanup` | Fechar browser (admin) |

### Validação de Email (Bearer token)
| Method | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/api/validate-email` | Validar 1 email `{email, checkSmtp}` |
| POST | `/api/validate-emails` | Batch até 50 emails |
| GET | `/api/validate-email/disposable-domains` | Lista de domínios bloqueados |

### Relatórios & Export (Bearer token)
| Method | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/reports/pipeline` | Pipeline completo |
| GET | `/api/reports/activity` | Log de atividades (?limit=) |
| GET | `/api/reports/sources` | Breakdown por fonte |
| GET | `/api/export/templates` | Listar templates de exportação |
| GET | `/api/export/json?template=outreach` | Exportar JSON |
| GET | `/api/export/csv?template=crm` | Exportar CSV |
| GET | `/api/export/sql?dialect=mysql&template=full` | Exportar SQL MySQL |
| GET | `/api/export/sql?dialect=postgresql&tableName=prospects` | Exportar SQL PostgreSQL |
| GET | `/api/export/xlsx?template=enrichment` | Download planilha XLSX |

### Cache & Tokens (Bearer token)
| Method | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/cache/stats` | Stats do cache |
| POST | `/api/cache/clear` | Limpar cache (admin) |
| GET | `/api/tokens` | Listar tokens (admin) |
| POST | `/api/tokens` | Criar token (admin) |
| DELETE | `/api/tokens/:id` | Desativar token (admin) |

### MCP — Model Context Protocol (Bearer token)
| Method | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/mcp` | MCP endpoint para agentes IA |

**MCP Methods:** `tools_list`, `leads_search`, `leads_create`, `leads_get`, `enrichment_add`, `pipeline_report`, `activity_log`

## 🤖 Integração com IAs (MCP)

```bash
# Buscar leads via MCP
curl -X POST http://127.0.0.1:3000/mcp \
  -H "Authorization: Bearer SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"method":"leads_search","params":{"limit":10}}'

# Listar ferramentas disponíveis
curl -X POST http://127.0.0.1:3000/mcp \
  -H "Authorization: Bearer SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"method":"tools_list"}'
```

## 📊 Estrutura dos Dados

### Lead
```json
{
  "id": "uuid",
  "company": "Nome da empresa",
  "name": "Contato",
  "email": "email@empresa.com",
  "phone": "(305) 555-1234",
  "website": "https://empresa.com",
  "city": "Miami",
  "address": "123 Main St",
  "source": "google_maps_headless",
  "status": "new",
  "rating": 4.5,
  "reviews": 120,
  "created_at": "2026-12-01T00:00:00.000Z"
}
```

### Enrichment
```json
{
  "lead_id": "uuid",
  "email_found": "contato@empresa.com",
  "website": "https://empresa.com",
  "instagram_url": "https://instagram.com/empresa",
  "services_offered": ["AC Repair", "Installation"],
  "tech_stack": ["WordPress", "Google Analytics"],
  "has_ssl": true,
  "confidence_score": 0.85
}
```

### Email Validation
```json
{
  "email": "contato@empresa.com",
  "valid": true,
  "score": 95,
  "reason": "Email verified via SMTP",
  "steps": {
    "syntax": {"valid": true},
    "disposable": {"is_disposable": false},
    "mx": {"valid": true, "primary_mx": "mail.empresa.com"},
    "smtp": {"verified": true}
  }
}
```

## 📤 Templates de Exportação

| Template | Colunas | Uso Ideal |
|----------|---------|-----------|
| `full` | 35 | Backup / auditoria completa |
| `outreach` | 12 | Prospecção direta |
| `crm` | 15 | Importar em CRM |
| `enrichment` | 18 | Análise de dados web |
| `minimal` | 6 | Lista rápida |

## 🏗️ Arquitetura

```
lead-prospector-api/
├── src/
│   ├── server.js              # Servidor principal
│   ├── middleware/
│   │   ├── auth.js            # Bearer token + roles
│   │   └── cache.js           # Cache em memória TTL
│   ├── routes/
│   │   ├── leads.js           # CRUD + dedup multi-chave
│   │   ├── reports.js         # Pipeline + activity
│   │   ├── email-validator.js # Validação de email
│   │   ├── scraper.js         # Rotas do scraper headless
│   │   └── export.js          # Export multi-formato
│   └── services/
│       ├── storage.js         # JSON file DB
│       ├── email-validator.js # DNS MX + SMTP + blacklist
│       ├── headless-scraper.js# Puppeteer headless + dedup
│       └── export-engine.js   # JSON/CSV/SQL/XLSX + templates
├── tests/
│   └── full-validation.js     # Suite de testes
├── data/                      # Auto-generated (gitignored)
├── .gitignore
├── LICENSE
├── package.json
└── README.md
```

## 🔒 Segurança

- **Helmet** — security headers
- **Rate Limiting** — 500 req/15min
- **CORS** — configurável
- **Bearer Token** — auth com roles e permissões
- **Dedup Multi-chave** — email, phone, company+city, website
- **Email Validator** — 100% local (DNS + SMTP)
- **Headless Browser** — `--no-sandbox --disable-gpu`, zero UI

## ⚙️ Configuração

Variáveis de ambiente opcionais:

| Variável | Default | Descrição |
|----------|---------|-----------|
| `PORT` | 3000 | Porta do servidor |
| `HOST` | 127.0.0.1 | Host de bind |

## 🧪 Testes

```bash
node tests/full-validation.js
```

## 📋 Roadmap

- [ ] Scheduler interno para scraping recorrente
- [ ] Webhook notifications
- [ ] Multi-city parallel scraping
- [ ] PostgreSQL/SQLite adapter nativo
- [ ] Docker support
- [ ] OpenAPI/Swagger docs
- [ ] Rate limiting por token individual
- [ ] Audit log persistente
- [ ] Plugin system para novas fontes

## 📄 License

Apache-2.0 — veja [LICENSE](LICENSE).