# AGENTS.md — Lei Máxima do Modelo Base SaaS (Vale para qualquer IA)

Antes de **qualquer** edição, criação de tela, componente, estilo, animação ou refatoração neste projeto (ou em qualquer SaaS derivado dele):

1. **Leia obrigatoriamente** `regras-sistema/00-MANUAL-MESTRE-SAAS.md`.
2. **Consulte obrigatoriamente as skills oficiais** em `.agents/skills/` (ex.: `anti-slop-design`, `frontend-design`, `dashboard-design`, `ui-ux-pro-max`, `humanizer`, `karpathy-guidelines`, `code_review`, `web_performance_optimization`, `tailwind-patterns`, `shadcn`) antes de propor ou editar código.
3. **Nunca invente padrões fora do Design System** (sem verde neon, sem `Lenis`, sem badges genéricas de IA, sem `<select>` nativo feio, sem entrada/saída seca sem suavização).
4. **Validação obrigatória em TODA geração/edição:**
   - Rode `tsc --noEmit` (deve sair `0`).
   - Rode `vite build` em alterações estruturais (deve sair `0`).
   - Confira visualmente nos **dois temas (Preto e Branco)** e em **Desktop + Mobile** para garantir zero corte de borda, zero pulo de ícone e zero duplicação.
5. **Segurança:** nunca commite `.env`, chaves de API, tokens ou bancos locais.
