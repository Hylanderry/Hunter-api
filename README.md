<div align="center">

# 🎯 Hunter

**A plataforma definitiva de prospecção segmentada, enriquecimento técnico e outreach.**

Campanhas isoladas · Enriquecimento sem IA · IA Opcional (Groq/OpenAI/Claude) · Self-hosted · MCP Nativo

[Reportar Bug](https://github.com/Hylanderry/Hunter-api/issues) · [Capturas de Tela](#-capturas-de-tela-do-sistema) · [API & MCP](#-api-rest--servidor-mcp) · [Contribuir (Pix)](https://botapix.com/s/hylander)

</div>

---

## 💝 Apoie o Projeto

Se o **Hunter** foi útil para você ou sua operação comercial, considere fazer uma doação para manter o desenvolvimento ativo:

🔗 **[botapix.com/s/hylander](https://botapix.com/s/hylander)**

Toda contribuição ajuda a manter infraestrutura, testes e o desenvolvimento de novas funcionalidades.

---

## ✨ O que é o Hunter?

O **Hunter** é uma plataforma self-hosted de inteligência comercial e prospecção B2B construída para operar com **campanhas completamente isoladas**. Diferente de scrapers genéricos que misturam listas e entregam contatos inválidos, o Hunter descobre empresas no Google Maps e SERP Dorks, executa Raio-X técnico multi-página, consulta dados cadastrais de CNPJ gratuitamente, valida entregabilidade de e-mail (MX/SPF/DMARC/SMTP), mantém memória de longa duração por lead e integra disparo cadenciado via Gmail OAuth2 multi-contas.

### Por que operações escolhem o Hunter?

| Recurso | Descrição |
| :--- | :--- |
| 🎯 **Campanhas isoladas** | Cada campanha opera como um workspace independente com fila, leads, crons e KPIs próprios |
| 🔍 **Coleta sem limite artificial** | Buscas configuráveis até `1000` por lote ou modo **Sem limite (até esgotar)** com proteção anti-duplicação |
| 🧠 **Enriquecimento 100% sem IA** | Deep Crawler detecta 116+ tecnologias/GTM/Pixels, redes sociais, WhatsApp e CNPJ público (BrasilAPI/CNPJ.ws) |
| 🤖 **IA opcional (BYOK)** | Suporte nativo a **Groq**, OpenAI, Anthropic Claude, Google Gemini ou Gateway próprio para copy e triagem |
| 🎛️ **Filtros tri-state completos** | Estrelas Mín/Máx, Avaliações Mín/Máx e filtros `Neutro / Sim / Não` para Telefone, WhatsApp, E-mail, Site, Redes e CNPJ |
| ⏱️ **Crons & Memória Longa** | Coleta contínua anti-duplicação (detecta cidade esgotada) e enriquecimento automático com histórico por lead |
| 📬 **Gmail OAuth2 multi-contas** | Rotação entre múltiplas contas Google com controle de cota diária segura e leitura de respostas |
| ⚡ **API REST & Servidor MCP** | Endpoints REST completos + servidor MCP nativo (`POST /mcp`) para integração com agentes externos |

---

## 🧠 Motor Nativo vs. IA Opcional

| Etapa | Motor Nativo (Sem IA · R$ 0) | IA Opcional (Groq / OpenAI / Claude / Gateway) |
| :--- | :--- | :--- |
| **Descoberta** | Google Maps (detecção automática Chrome/Edge) + SERP Dorks | — |
| **Enriquecimento** | Deep Crawl multi-página, 116+ techs/pixels, redes sociais e CNPJ gratuito | — |
| **Validação de E-mail** | Sintaxe, MX, SPF, DMARC, catch-all e handshake SMTP | — |
| **Qualificação & Copy** | Score `0–100`, tags de lacuna e templates prontos | Diagnóstico comercial personalizado, e-mail 1-a-1 único e triagem de respostas |

---

## 📸 Capturas de Tela do Sistema

### Seleção de Campanhas & Wizard (Motor + IA Opcional)
| Seleção de Campanhas (`/inicio`) | Wizard — Motor Hunter & MCP |
| :---: | :---: |
| ![Seleção de Campanhas](./docs/screenshots/01-inicio-selecao.png) | ![Wizard Motor e MCP](./docs/screenshots/02-wizard-motor-mcp.png) |

| Wizard — IA Externa Opcional | Dashboard Isolado (`/painel`) |
| :---: | :---: |
| ![Wizard IA Opcional](./docs/screenshots/03-wizard-ia-opcional.png) | ![Dashboard Operacional](./docs/screenshots/04-dashboard.png) |

### Prospecção, Filtros, Raio-X & Crons
| Busca & Filtros Completos (`/prospeccao`) | Raio-X de Site & CNPJ Gratuito |
| :---: | :---: |
| ![Prospecção e Filtros](./docs/screenshots/05-prospeccao-filtros.png) | ![Raio-X e CNPJ](./docs/screenshots/06-prospeccao-raiox-cnpj.png) |

| Jobs, Fila & Crons Automatizados (`/jobs`) | Base de Leads Separada (`/leads`) |
| :---: | :---: |
| ![Jobs e Crons](./docs/screenshots/07-jobs-crons.png) | ![Tabelas Separadas de Leads](./docs/screenshots/08-leads-tabelas.png) |

### Detalhes do Lead, Gmail Multi-Contas, Docs & Configurações Globais
| Modal de Detalhes & Stack Detectada | Gmail OAuth2 Multi-Contas (`/gmail`) |
| :---: | :---: |
| ![Detalhes do Lead](./docs/screenshots/09-leads-detalhe.png) | ![Gmail OAuth2](./docs/screenshots/10-gmail-oauth.png) |

| Documentação Interativa (`/documentacao`) | Configurações Gerais — API & MCP (`/configuracoes`) |
| :---: | :---: |
| ![Documentação da API](./docs/screenshots/11-documentacao-api.png) | ![Configurações API e MCP](./docs/screenshots/12-configuracoes-mcp.png) |

---

## 🚀 Quick Start

### Windows — 1 Clique (`Hunter-Launcher.bat`)
```powershell
# Clone o repositório
git clone https://github.com/Hylanderry/Hunter-api.git
cd Hunter-api

# Execute o launcher automático (instala dependências, faz build e abre o painel)
.\Hunter-Launcher.bat
```

### Manual (Node.js 20+)
```bash
# Instale as dependências do backend
npm install

# Compile o frontend de produção
cd frontend && npm install && npm run build && cd ..

# Inicie o servidor local (use PORT=3010 se a porta 3000 estiver ocupada)
node src/server.js

# Verifique a saúde da API
curl http://127.0.0.1:3000/health
```

### Requisitos Mínimos
- **Node.js 20+** e npm 10+
- **Chrome ou Microsoft Edge** instalados no sistema (detectados automaticamente pelo crawler)
- **Mínimo:** 2GB RAM, 2 CPUs, 1GB disco livre

---

## 🏗️ Arquitetura

```text
Hunter-api/
├── src/
│   ├── server.js                      # Servidor Express + MCP + SPA Static Serving
│   ├── middleware/
│   │   ├── auth.js                    # Autenticação Bearer + sessão automática localhost
│   │   └── cache.js                   # Cache em memória TTL com invalidação automática
│   ├── routes/
│   │   ├── campaigns.js               # Workspaces isolados + status health (verde/amarelo/vermelho)
│   │   ├── scraper.js                 # Jobs, Dorks Preview, Raio-X e Consulta CNPJ
│   │   ├── leads.js                   # CRUD + filtros completos (estrelas, reviews, tri-state, redes)
│   │   ├── crons.js                   # Crons automatizados + memória de longa duração
│   │   ├── gmail.js                   # OAuth2 multi-contas, fila de disparo e inbox
│   │   ├── export.js                  # Exportação filtrada (CSV, XLSX, JSON, SQL)
│   │   ├── settings.js                # API & MCP Global + teste ao vivo de IA
│   │   ├── email-validator.js         # Validação unitária e em lote (MX/SPF/DMARC/SMTP)
│   │   └── reports.js                 # KPIs do pipeline isolados por campanha e auditoria
│   └── services/
│       ├── scraper-queue.js           # Fila concorrente + detecção cidade esgotada vs filtro restrito
│       ├── deep-crawler.js            # Crawler híbrido HTTP + Stealth Browser (auto Chrome/Edge)
│       ├── tech-detector.js           # 116+ assinaturas de tecnologias, GTM e pixels
│       ├── lead-scorer.js             # Scoring 0–100 + gate de segmentação tri-state
│       ├── cron-scheduler.js          # Scheduler de coleta contínua e enriquecimento + IA
│       ├── ai-client.js               # Cliente unificado Groq / OpenAI / Claude / Gemini / Gateway
│       ├── gmail-oauth.js             # Fluxo OAuth2 oficial e REST Gmail v1
│       ├── email-validator.js         # Motor local de validação DNS + SMTP
│       ├── export-engine.js           # Gerador CSV, XLSX, JSON e SQL
│       ├── storage.js                 # Persistência local com dedup multi-chave canônica
│       └── sources/
│           ├── google-maps.js         # Descoberta Google Maps com expansão por zonas
│           ├── serp-dorks.js          # Motor de Google Dorks segmentados
│           └── cnpj-enricher.js       # Consulta gratuita BrasilAPI + fallback CNPJ.ws
├── frontend/                          # Painel React 18 + Vite + Tailwind + Radix + Framer Motion
│   └── src/
│       ├── pages/                     # /inicio, /painel, /prospeccao, /jobs, /leads, /gmail, /configuracoes...
│       ├── components/                # StudioShell, ThemeStudioModal (Preto/Branco + ASCII), UI
│       ├── hooks/                     # TanStack React Query hooks isolados por campanha
│       └── lib/                       # hunterApi, routePrefetch, themeEngine
├── docs/screenshots/                  # Capturas de tela do sistema
├── scripts/hunter-launcher.ps1        # Instalador e gerenciador localhost
├── .github/CODEOWNERS                 # Controle de revisão obrigatório
├── docker-compose.yml                 # Deploy containerizado opcional
├── LICENSE                            # Licença proprietária
└── README.md
```

---

## 🔌 API REST & Servidor MCP

### Autenticação
Em `127.0.0.1` / `localhost`, o painel obtém automaticamente a sessão via `GET /api/local-session`. Para chamadas externas, envie o Bearer Token no header `Authorization`:

```http
Authorization: Bearer <seu_token_api>
```

### Endpoints Principais

| Operação | Método | Endpoint | Descrição |
| :--- | :--- | :--- | :--- |
| Health | `GET` | `/health` | Status do servidor, uptime e total de leads |
| Campanhas | `GET` / `POST` / `PATCH` | `/api/campaigns` | Gerenciar workspaces isolados e pausar/retomar |
| Iniciar Busca | `POST` | `/api/scrape/jobs` | Enfileirar busca segmentada com filtros completos |
| Preview Dorks | `POST` | `/api/scrape/dorks/preview` | Visualizar queries de busca antes de rodar |
| Raio-X Site | `POST` | `/api/scrape/inspect` | Auditar stack, GTM, pixels, redes sociais e contatos |
| Consulta CNPJ | `GET` | `/api/scrape/cnpj/:cnpj` | Dados oficiais e QSA gratuitos (BrasilAPI / CNPJ.ws) |
| Validar E-mail | `POST` | `/api/validate-email` | Validação unitária (`POST /api/validate-emails` para lote) |
| Base de Leads | `GET` / `PATCH` / `DELETE` | `/api/leads` | Listagem filtrada por campanha, estrelas, tri-state e redes |
| Exportação | `GET` | `/api/export/:format` | Download filtrado (`csv`, `xlsx`, `json`, `sql`) |
| Crons & Memória | `GET` / `POST` | `/api/crons` · `/api/memory/:id` | Coleta contínua, enriquecimento IA e memória longa |
| Gmail OAuth2 | `GET` / `POST` | `/api/gmail/*` | Config OAuth2, contas conectadas, disparo e inbox |
| Config Global | `GET` / `POST` | `/api/settings/global` | Provedor IA padrão, MCP global e `/api/settings/test-ai` |
| Servidor MCP | `POST` | `/mcp` | Execução de ferramentas por agentes externos (`tools_list`, `leads_search`, `scrape_inspect`, etc.) |

---

## ⚙️ Configuração

| Seção | Variáveis / Onde Configurar | Obrigatório |
| :--- | :--- | :---: |
| **Servidor** | `PORT` (padrão `3000`), `HOST` (`127.0.0.1`) em `.env` | Não |
| **Navegador Crawler** | `PUPPETEER_EXECUTABLE_PATH` (opcional — Chrome/Edge detectado automaticamente) | Não |
| **IA Global (BYOK)** | Configurado em `/configuracoes` (`Groq`, `OpenAI`, `Claude`, `Gemini`, `Gateway`) | Não |
| **Gmail OAuth2** | `Client ID` + `Client Secret` em `/gmail` (callback `/api/gmail/oauth/callback`) | Apenas p/ envios |
| **CNPJ Público** | BrasilAPI + CNPJ.ws integrados nativamente sem chave | Automático |
| **API & MCP** | Toggles globais em `/configuracoes` (`data/global_settings.json`) | Automático |

---

## 📦 Deploy Self-Hosted / Docker

```bash
# Subir via Docker Compose na sua máquina ou VPS
docker compose up -d --build

# Verificar logs
docker compose logs -f
```

---

## 📄 Licença

Copyright © 2026 **Hunter** (Hylanderry). Todos os direitos reservados.

Este software é proprietário e confidencial. Nenhuma licença é concedida para uso, cópia, modificação, fusão, publicação, distribuição, sublicenciamento ou venda de cópias do Software, exceto conforme expressamente autorizado por escrito pelo detentor dos direitos autorais.

Consulte o arquivo [LICENSE](./LICENSE) para os termos completos.

---

## ⚠️ Aviso Legal

Este projeto contém mecanismos de controle de propriedade e revisão obrigatória ([`.github/CODEOWNERS`](./.github/CODEOWNERS)). Tentativas de engenharia reversa, descompilação, clonagem ou redistribuição não autorizada violam os termos da licença e podem resultar em ação legal.

O código-fonte é disponibilizado exclusivamente para auditoria e operação autorizada. O uso comercial por terceiros requer autorização expressa do detentor dos direitos autorais.
