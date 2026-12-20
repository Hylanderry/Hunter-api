# Mega Skill Universal — H-Unit - Apha Studio (`v1.0`)

> Compatível com **Google Antigravity**, **Claude Code**, **Hermes**, **Cursor** e **Codex**.
> Esta documentação é a interface oficial para agentes de IA operarem o H-Unit Studio sem expor controles técnicos ou visual "self-hosted" para o usuário final na interface web.

## 1. Arquitetura do Produto
- **Interface Web (Camada de Produto):** `painel/frontend/` — experiência limpa estilo estúdio SaaS, sem tela de login, sem botões de depuração de agente na barra superior e sem termos técnicos de banco/servidor visíveis ao usuário.
- **Motor Local (Camada de Serviço):** `painel/backend/` — API REST local (`http://127.0.0.1:8000`) com persistência SQLite (`painel/dados/painel.db`) e sincronização de pastas do estúdio.
- **Ponte Silenciosa para Agentes (DOM/Browser):** `window.__HUNIT_AGENT__` e `CustomEvent('hunit:command')` permanecem disponíveis silenciosamente para automação no navegador (Hermes / Playwright / Chrome DevTools), sem botão visível na UI.

## 2. Como qualquer IA deve operar o H-Unit
1. **Ler estado atual:** `GET http://127.0.0.1:8000/api/bootstrap`
2. **Criar canal (cria registro + estrutura de pastas):** `POST http://127.0.0.1:8000/api/channels`
3. **Atualizar molde do canal:** `PUT http://127.0.0.1:8000/api/channels/:slug`
4. **Gerenciar jobs de produção:** `POST /api/production` · `DELETE /api/production/:id`
5. **Sincronizar vídeos prontos:** `POST /api/uploads/sync` · `PUT /api/uploads/:id`
6. **Validar Zernio (todas as plataformas):** `POST /api/integrations/zernio/validate`
7. **Consultar saldo real ElevenLabs:** `GET /api/integrations/elevenlabs/quota`
8. **Salvar credencial YouTube OAuth:** `POST /api/integrations/youtube/client-secret`
9. **Controlar navegação via navegador (Hermes/IDE):**
   ```js
   window.__HUNIT_AGENT__.dispatch('ping');
   window.__HUNIT_AGENT__.navigate('/inicio');
   window.__HUNIT_AGENT__.dispatch('selectChannel', { channelId: 'meu-canal' });
   window.__HUNIT_AGENT__.refresh();
   ```

## 3. Regras Invioláveis
- **Zero dados fictícios:** nunca injetar canais, métricas, vendas ou ideias falsas.
- **Inibir o que não tem dado real:** Gateways/MCP, Cortes de YouTubers, download de modelos locais de voz, caçada sem `YOUTUBE_API_KEY` e upload direto YouTube sem OAuth permanecem bloqueados com aviso claro.
- **Segurança de publicação (GitHub):** nunca vincular canais pessoais do criador por padrão e nunca incluir `.env`, `client_secret.json`, `painel.db` ou tokens em commits.
- **Selo sintético:** manter sempre `containsSyntheticMedia: false` (`semTagIA: true`).
