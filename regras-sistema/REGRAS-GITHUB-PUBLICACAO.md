# Regras de Publicação no GitHub (Repositório Limpo)

Antes de qualquer `git commit` ou `git push`:

1. **Nunca subir canais pessoais:** o sistema inicia com **0 canais vinculados** por padrão (`HUNIT_INCLUDE_LEGACY_CHANNELS=0`), pronto para cada usuário criar os próprios canais.
2. **Arquivos obrigatoriamente ignorados (`.gitignore`):**
   - `painel/.env`
   - `painel/client_secret.json`
   - `painel/dados/` (`painel.db`, `tokens/`)
   - `painel/canais/` (`zernio.env`, `youtube-token.json`, `conexoes.json`)
   - `0-marcas/`, `3-referencias/`, `6-prontos/` (mídias e marcas pessoais do criador)
3. **O que sobe no GitHub:**
   - `painel/frontend/` (interface H-Unit - Apha Studio)
   - `painel/backend/` (API local Node 22 + SQLite)
   - `painel/regras-sistema/` (Mega Skill universal + regras de UI, vídeo e GitHub)
   - `painel/INICIAR-HUNIT.ps1`
   - Catálogo público de estilos sem marcas/nomes de terceiros.
