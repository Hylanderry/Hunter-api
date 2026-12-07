# 🎯 Hunter API & Painel B2B

Plataforma self-hosted completa para **prospecção segmentada B2B**, **detecção de 116+ tecnologias e sistemas acoplados**, **enriquecimento de CNPJ/WhatsApp/Subdomínios**, **validação local de e-mail**, **painel web operacional** e **MCP para agentes de IA**.

---

## ✨ Principais Recursos

- **Launcher Automático (`Hunter-Launcher.bat`)** — duplo clique no Windows para instalar todas as dependências (backend + frontend), gerar tokens, rodar `npm run build`, subir tudo em localhost e encerrar os terminais com 1 tecla.
- **Painel Web Operacional (`frontend/`)** — React + Vite + Tailwind (acesso direto sem tela de login) com Dashboard, Busca Segmentada, Raio-X de Sites/CNPJ, Fila de Tarefas em tempo real, Banco de Leads com filtros avançados, Exportação XLSX/CSV e Auditoria.
- **Scraper Avançado & Segmentado:**
  - **Google Maps com Expansão por Zonas/Bairros (`zones`)**
  - **Motor de SERP Dorks Segmentados** por nicho, cidade, sistema-alvo e canal (`web`, `instagram`, `linkedin`, `subdomains`)
  - **Crawler Híbrido Multi-Página (`axios` + `cheerio` + Puppeteer Stealth)** que varre Home + `/contato` + `/sobre` + `/privacidade`
- **Detector de Sistemas & Infra (`tech-detector.js`)** — identifica **116+ assinaturas** (WordPress, Shopify, Nuvemshop, VTEX, RD Station, HubSpot, Feegow, Doctoralia, Trinks, Asaas, Meta Pixel, GA4, Cloudflare, etc.), JSON-LD e saúde técnica (SSL, mobile, SEO).
- **Enriquecimento CNPJ & WhatsApp** — validação matemática Módulo-11 de CNPJ + consulta societária (Razão Social, Porte, CNAE e Sócios/QSA) e extração normalizada de WhatsApp/telefones BR e internacionais.
- **Lead Scoring & Oportunidades** — 9 presets de nicho, `lead_score` (0–100), `digital_maturity_score`, tags de lacuna (`no_ads_pixel`, `no_crm_automation`, `no_scheduling_system`, etc.) e `pain_hypothesis` automático.
- **Dedup Canônica & Proteção Anti-Loop** — normaliza domínios (`www`, `https`, UTM, `/` final), empresas (`LTDA`, `ME`, acentos), telefones/WhatsApp e bloqueia e-mails *placeholder* e loops de redirecionamento.
- **MCP Endpoint (`POST /mcp`)** — integração nativa com agentes de IA.
- **Exportação Multi-Formato** — `JSON`, `CSV`, `SQL` (MySQL/PostgreSQL) e `XLSX` com template `segmented` e filtros direto na URL.

---

## 🚀 Quick Start (Windows — 1 Clique)

1. Clone ou baixe o repositório:
   ```bash
   git clone https://github.com/Hylanderry/Hunter-api.git
   cd Hunter-api
   ```
2. Dê **duplo clique em `Hunter-Launcher.bat`** (na raiz do projeto).
   - Ele instala automaticamente todas as dependências do backend e do `frontend/`, configura `frontend/.env.local`, executa `npm run build`, inicia API (`3000`) + Painel (`5173`), abre o navegador e oferece a opção **`[4] Matar terminais e encerrar tudo`**.

### Quick Start Manual (Dev)
```bash
# Terminal 1 — Backend API
npm install
npm start

# Terminal 2 — Painel Frontend
cd frontend
npm install
npm run dev
```

- **Painel Web:** `http://localhost:5173`
- **API Info:** `http://127.0.0.1:3000`
- **Health Check:** `http://127.0.0.1:3000/health`

Os tokens são gerados automaticamente na primeira execução em `data/api_tokens.json` (`admin`, `agent`, `readonly`).

---

## 🐳 Docker (Opcional)

```bash
cp .env.example .env
docker compose up -d --build
```

---

## 📡 Principais Endpoints da API

Todas as rotas `/api/*` e `/mcp` requerem header `Authorization: Bearer <token>`.

### Scraping Segmentado, Raio-X & CNPJ
| Method | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/scrape/presets` | Lista presets de nicho, 116+ tecnologias/sistemas e tags de oportunidade |
| POST | `/api/scrape/jobs` | Enfileira job concorrente (`discover`, `urls` ou `re_enrich`) com filtros |
| GET | `/api/scrape/jobs` | Lista histórico e progresso dos jobs na fila |
| GET | `/api/scrape/jobs/:id` | Detalhes, dorks executadas, funil de rejeição e leads do job |
| POST | `/api/scrape/jobs/:id/cancel` | Cancela job em andamento ou na fila |
| POST | `/api/scrape/inspect` | Raio-X multi-página de um site/sistema (opcional `saveLead: true`) |
| POST | `/api/scrape/dorks/preview` | Pré-visualiza Dorks segmentados por nicho/sistema/canal |
| GET | `/api/scrape/cnpj/:cnpj` | Valida e enriquece CNPJ + Quadro de Sócios (QSA) |
| POST | `/api/scrape/run` | Rota legada compatível de scraping direto |
| GET | `/api/scrape/status` | Status do scraper e da fila |

### Leads, Validação & Exportação
| Method | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/leads` | Lista com filtros (`niche`, `status`, `priority`, `city`, `tech`, `missing_tech`, `opportunity`, `min_score`, `has_whatsapp`, `has_email`, `has_cnpj`, `q`) |
| GET | `/api/leads/:id` | Detalhes completos do lead + enriquecimentos |
| POST | `/api/leads` | Cria lead com deduplicação canônica automática |
| PATCH | `/api/leads/:id` | Atualiza dados/status do lead |
| DELETE | `/api/leads/:id` | Remove lead |
| POST | `/api/validate-email` | Validação local de e-mail (sintaxe, descartáveis, MX, SMTP) |
| GET | `/api/export/:format` | Exporta `json`, `csv`, `sql` ou `xlsx` (`?template=segmented&niche=...`) |

### MCP (`POST /mcp`)
Métodos disponíveis: `tools_list`, `leads_search`, `leads_create`, `leads_get`, `enrichment_add`, `scrape_presets`, `scrape_inspect`, `scrape_dorks_preview`, `scrape_job_start`, `scrape_job_status`, `cnpj_lookup`, `pipeline_report`, `activity_log`.

---

## 🏗️ Arquitetura do Projeto

```text
Hunter-api/
├── Hunter-Launcher.bat              # Executável Windows (install, build, start, kill)
├── scripts/
│   └── hunter-launcher.ps1          # Orquestrador interativo do launcher
├── src/
│   ├── server.js                    # Express + Auth + Cache + MCP + Dashboard
│   ├── middleware/                  # auth.js, cache.js
│   ├── routes/                      # leads, scraper, export, reports, email-validator
│   └── services/
│       ├── tech-detector.js         # 116+ assinaturas de sistemas/tech + saúde técnica
│       ├── deep-crawler.js          # Crawler híbrido + WhatsApp/BR + CNPJ + subdomínios
│       ├── lead-scorer.js           # Presets de nicho, scoring e filtros segmentados
│       ├── scraper-queue.js         # Fila concorrente e pipeline segmentado
│       ├── sources/                 # google-maps.js, serp-dorks.js, cnpj-enricher.js
│       ├── storage.js               # Banco JSON + dedup canônica + invalidação de cache
│       ├── export-engine.js         # JSON / CSV / SQL / XLSX + template segmented
│       └── email-validator.js       # DNS MX + SMTP local
├── frontend/                        # Painel React + Vite + Tailwind (sem login)
├── tests/                           # full-validation, segmented-scraper-validation, anti-loop-dedup
├── Dockerfile & docker-compose.yml  # Empacotamento Docker (API + Redis + Postgres)
└── package.json
```

---

## 🧪 Testes

```bash
# Backend — Validação completa da API (com servidor rodando)
npm test

# Backend — Scraper segmentado E2E
npm run test:scraper

# Backend — Proteção anti-loop e dedup canônica
npm run test:anti-loop

# Frontend — Typecheck, Vitest e Build
cd frontend
npm run typecheck && npm run test && npm run build
```

---

## 📄 Licença

Apache-2.0 — veja [LICENSE](LICENSE).
