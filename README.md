# Hunter

Plataforma self-hosted completa para **prospecção segmentada**, **enriquecimento técnico automatizado**, **validação de e-mail**, **gestão de campanhas isoladas**, **envio multi-contas Gmail OAuth2** e **servidor MCP**.

> **Aviso de Propriedade (`All Rights Reserved`):** Este projeto é **software proprietário** e não é open source. Clonagem, redistribuição, uso comercial não autorizado e engenharia reversa são proibidos nos termos de [`LICENSE`](./LICENSE). Qualquer alteração requer aprovação do proprietário ([`.github/CODEOWNERS`](./.github/CODEOWNERS)).

---

## Arquitetura do Sistema

```mermaid
flowchart LR
  UI["Painel Web (/inicio · /painel · /prospeccao · /leads · /jobs · /gmail)"] --> API["Hunter API (Express + Auth Localhost)"]
  API --> Q["Scraper Queue & Crons (Anti-Duplicação)"]
  Q --> SRC["Google Maps + SERP Dorks"]
  SRC --> ENR["Deep Crawler (116+ Techs · Redes Sociais) + CNPJ Público (BrasilAPI/CNPJ.ws) + DNS/SMTP"]
  ENR --> SEG["Gate de Segmentação (Estrelas · Avaliações · Tri-State)"]
  SEG --> DB[("Base Local JSON + Memória Longa")]
  DB --> OUT["Gmail OAuth2 Multi-Contas + IA Opcional (Groq/OpenAI/Claude/Gateway)"]
  API --> MCP["Servidor MCP (POST /mcp)"]
```

---

## Motor Nativo vs. IA Opcional

O Hunter funciona **100% sem IA** para descoberta, enriquecimento e validação:

| Etapa | Motor Nativo (Sem IA · R$ 0) | IA Opcional (Groq / OpenAI / Claude / Gemini / Gateway) |
| :--- | :--- | :--- |
| **Descoberta** | Google Maps (com detecção automática de Chrome/Edge) + SERP Dorks | — |
| **Enriquecimento** | Deep Crawl multi-página, 116+ tecnologias/pixels, redes sociais, WhatsApp e CNPJ público gratuito (BrasilAPI + CNPJ.ws) | — |
| **Validação de E-mail** | Sintaxe, MX, SPF, DMARC, catch-all e handshake SMTP | — |
| **Qualificação & Abordagem** | Score `0–100`, tags de oportunidade e templates prontos | Traduz o Raio-X em diagnóstico comercial, gera e-mails 1-a-1 únicos e classifica respostas no Gmail |

---

## Módulos Principais

- **Seleção de Campanhas (`/inicio`):** Workspaces isolados com wizard em 4 etapas (Identidade, Fontes & Regras, Motor & IA Opcional, Confirmação) e bolinha de status na barra lateral (`Verde`: ativa, `Amarela`: pendências, `Vermelha`: pausada).
- **Dashboard (`/painel`):** KPIs em tempo real isolados por campanha, distribuição por nicho, saúde de entregabilidade, atividade ao vivo e controle de Pausar/Retomar.
- **Prospecção & Segmentação (`/prospeccao`):**
  - Coleta configurável até `1000` por lote ou **Sem limite (até esgotar a cidade/nicho)** com distinção automática entre **Cidade Esgotada** e **Segmentação Muito Restrita** (popup com sugestão de relaxamento).
  - Filtros completos: **Estrelas Mín/Máx**, **Avaliações Mín/Máx**, **Tri-state (`Neutro` / `Sim` / `Não`)** para Telefone, WhatsApp, E-mail, Site, Redes Sociais e CNPJ, além de filtro por rede social (`Instagram`, `LinkedIn`, `Facebook`, `TikTok`, `YouTube`).
  - **Raio-X de Site**, **Consulta CNPJ Gratuita** e **Validador de E-mail** (unitário e em lote).
  - Exportação direta **CSV / Excel** respeitando a campanha e filtros ativos.
- **Jobs, Fila & Crons (`/jobs`):** Orquestração em tempo real + Crons de **Coleta Contínua** (anti-duplicação) e **Enriquecimento + Memória de Longa Duração** (`data/lead_memory.json`).
- **Base de Leads Separada (`/leads`):** 4 tabelas dedicadas (`Prontos p/ Envio`, `Fila Outreach & Enviados`, `Risco / Sem E-mail`, `Todos`), ações em lote e modal de detalhes completo.
- **Gmail OAuth2 Multi-Contas (`/gmail`):** Conexão oficial via Google Cloud Console, rotação de contas, cota diária segura e leitura de respostas.
- **Configurações Gerais (`/configuracoes`):** Gestão de API & MCP Global (`/mcp`), provedor de IA padrão (Groq, OpenAI, Claude, Gemini, Gateway) com botão **Testar IA**, gerenciamento de tokens e personalização de tema (Preto / Branco + ASCII).
- **Documentação & Ajuda (`/documentacao` e `/ajuda`):** Referência interativa da API com exemplos cURL copiáveis e guia completo do Google Cloud OAuth2.

---

## Capturas de Tela do Sistema

### Seleção de Campanhas & Wizard (Motor + IA Opcional)
| Seleção de Campanhas (`/inicio`) | Wizard — Motor Hunter & MCP |
| :---: | :---: |
| ![Seleção de Campanhas](./docs/screenshots/01-inicio-selecao.png) | ![Wizard Motor e MCP](./docs/screenshots/02-wizard-motor-mcp.png) |

| Wizard — IA Externa Opcional | Dashboard Isolado por Campanha (`/painel`) |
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

## Como Executar (Quick Start)

### Windows — 1 Clique (`Hunter-Launcher.bat`)
1. Execute **`Hunter-Launcher.bat`** na raiz do projeto.
2. O script instala dependências (backend + frontend), executa `npm run build`, inicia o servidor local e abre o painel automaticamente.

### Manual (Node.js 20+)
```bash
# Instalar dependências do backend
npm install

# Compilar o frontend
cd frontend
npm install
npm run build
cd ..

# Iniciar o servidor (porta padrão 3000; use PORT=3010 se a 3000 estiver ocupada)
node src/server.js
```

Acesse **`http://127.0.0.1:3000`** (em localhost a autenticação é feita automaticamente via `/api/local-session`, sem tela de login).

---

## Principais Endpoints da API

| Método | Endpoint | Descrição |
| :--- | :--- | :--- |
| `GET` | `/health` | Status do servidor, uptime e total de leads |
| `GET` / `POST` | `/api/campaigns` | Listar e criar campanhas isoladas |
| `POST` | `/api/scrape/jobs` | Enfileirar busca segmentada com filtros completos |
| `POST` | `/api/scrape/dorks/preview` | Gerar preview de SERP Dorks |
| `POST` | `/api/scrape/inspect` | Raio-X técnico de site (stack, GTM, pixels, redes, CNPJ) |
| `GET` | `/api/scrape/cnpj/:cnpj` | Consulta cadastral gratuita via BrasilAPI / CNPJ.ws |
| `POST` | `/api/validate-email` | Validação unitária (MX, SPF, DMARC, SMTP) |
| `POST` | `/api/validate-emails` | Validação em lote |
| `GET` | `/api/leads` | Listagem com filtros avançados e `campaign_id` |
| `GET` | `/api/export/:format` | Exportação filtrada (`csv`, `xlsx`, `json`, `sql`) |
| `GET` / `POST` | `/api/crons` | Crons de coleta contínua e enriquecimento + memória longa |
| `GET` / `POST` | `/api/settings/global` | Configurações globais de IA e MCP |
| `POST` | `/api/settings/test-ai` | Teste ao vivo da conexão com IA (Groq/OpenAI/Claude/Gemini) |
| `POST` | `/mcp` | Servidor MCP nativo para agentes externos |

---

## Apoie o Projeto (Donate via Pix)

Se o **Hunter** ajuda sua operação e você deseja apoiar a evolução contínua do projeto:

- **Pix (Donate):** [botapix.com/s/hylander](https://botapix.com/s/hylander)

---

## Licença & Autor

Desenvolvido e mantido exclusivamente por **Hylanderry**.  
Todos os direitos reservados. Consulte [`LICENSE`](./LICENSE) para os termos completos.
