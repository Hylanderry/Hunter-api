# 00 — Manual Mestre do Modelo Base SaaS (Arquitetura, UI/UX, Animações & Validação)

> **Propósito:** Este repositório (`Modelo-Base-SaaS-HStudio`) é o **mostruário vivo e modelo base oficial** para todos os próximos SaaS. Todas as páginas, caixas, popups, animações, ASCII, barra lateral e loadings aqui servem como referência visual e técnica obrigatória.

---

## 1. Governança Skills-First (Obrigatório Antes de Editar)
Antes de alterar qualquer componente, layout, animação, banco ou rota:
1. Abrir a pasta `.agents/skills/` e ler os `SKILL.md` correspondentes à tarefa:
   - **UI/UX & Anti-Slop:** `anti-slop-design`, `ui-ux-pro-max`, `frontend-design`, `perfect-ui`, `interface-design`, `dashboard-design`, `kpi-dashboard-design`, `design-system`
   - **Texto sem cara de IA:** `humanizer`
   - **Código limpo & revisão:** `karpathy-guidelines`, `code_review`, `react-best-practices`, `software_architecture`
   - **Tailwind & Componentes:** `tailwind-patterns`, `tailwind-design-system`, `shadcn`
   - **Performance & Segurança:** `web_performance_optimization`, `security_audit`
2. Nunca criar skills manuais improvisadas para substituir skills oficiais.

---

## 2. Sistema de Cores & Profundidade (Glassmorphism Monocromático)
- **Temas oficiais (apenas 2, sem seletor aleatório de cores primárias):**
  - **Preto (Escuro — Padrão):** base OLED `#09090B`, superfícies translúcidas em camadas (`surface-1`, `surface-2`, `surface-3`, `surface-inset`), texto `#FAFAFA`, secundário `#A1A1AA`.
  - **Branco (Claro):** base `#FAFAFA` / `#FFFFFF`, superfícies com sombra real e vidro limpo, texto `#09090B`, bordas sutis de alto contraste.
- **Regra do Azul:** usar azul (`text-blue-600 dark:text-blue-400`) **EXCLUSIVAMENTE** em links externos, redirects de ajuda e tutoriais.
- **Proibido:**
  - **ZERO verde neon**, roxo genérico de IA, gradientes arco-íris em botões ou cards.
  - **ZERO** texto ilegível sobre vidro (toda superfície glassmorphism deve ter contraste AA/AAA nos dois temas).
- **Hierarquia de Caixas (4 níveis travados em `index.css`):**
  - `surface-1`: containers principais de seção (`backdrop-blur`, borda sutil, sombra de profundidade).
  - `surface-2`: cards internos clicáveis, itens de grade e sub-blocos elevados.
  - `surface-3`: **exclusivo para Popups, Modais e Dropdowns** (maior elevação, vidro mais denso, borda definida).
  - `surface-inset`: campos rebaixados, blocos internos de resumo, tags e áreas de leitura.

---

## 3. Tipografia, Tamanhos & Espaçamentos
- **Títulos de página:** `text-lg font-semibold tracking-tight` + subtítulo `text-xs text-muted-foreground` dentro de cabeçalho com `border-b border-border pb-4`.
- **Números, contadores, códigos, rotas e valores monetários:** sempre `font-mono tabular-nums` (nunca deixar números "dançando" ao atualizar).
- **Textos longos:** usar `ExpandableTextarea` (`resize-none` no campo + botão de expandir abrindo popup glassmorphism rolável). Nunca deixar `<textarea>` redimensionável deformar cards.
- **Rótulos claros:** sempre sinalizar `(Obrigatório)` ou `(Opcional)` nos formulários. Remover frases infladas ou cara de IA (ex.: nunca escrever "IDEAL 800x800 px (1:1)" em caixa alta gritando).
- **Formato dos cards:** equilibrados e mais quadrados/compactos, nunca esticados/retangulares exagerados.

---

## 4. Fundo ASCII Interativo (Obrigatório e Polido)
- Implementado em `frontend/src/components/background/AsciiBackground.tsx` e controlado pelo `ThemeStudioModal.tsx`.
- **Regras travadas:**
  - Movimento constante e orgânico (`requestAnimationFrame`), com botão claro para **Ligar / Desligar**.
  - Paletas pré-estabelecidas (incluindo **Rainbow** exclusivamente para o efeito ASCII), além do fundo sólido limpo sem ASCII.
  - **Zero duplicação / zero pisca-pisca** ao abrir/fechar o popup de Aparência.
  - O popup de personalização ASCII abre **organizado ao lado** do modal principal de Aparência (nunca esmagando o conteúdo nem abrindo drawer lateral quebrado), com mesma largura `w-[min(90vw,360px)]` e `shrink-0` em telas menores.

---

## 5. Popups, Modais e Transições (Suavização Obrigatória)
- **Proibido abrir ou fechar no seco.** Todo popup/modal deve usar:
  - `createPortal(..., document.body)` (evita corte por `overflow-hidden` ou `backdrop-filter` pai).
  - `AnimatePresence` + `motion.div` com curva oficial `MODAL_EASE = [0.22, 1, 0.36, 1]`.
  - Classe `surface-3` com borda limpa, sombra profunda e fechamento por `Esc` + clique no backdrop.
- **Avisos de configuração externa:** usar `ExternalSetupWarningModal` com barra de progresso suave a 60fps (`requestAnimationFrame`) de 5s antes de liberar o botão principal + link de Ajuda.
- **Selects e Checkboxes:** proibido `<select>` HTML cru ou checkbox azul padrão do navegador — usar Radix `Select` (`surface-3`) e toggles monocromáticos do sistema.

---

## 6. Barra Lateral (Sidebar) & Cabeçalho
- **Cabeçalho interligado:** altura fixa `h-12` na logo da sidebar e na barra superior do workspace (alinhamento pixel a pixel).
- **Zero scroll na barra lateral** em desktop padrão (itens compactos `h-7`, grupos limpos com divisória sutil).
- **Pin / Unpin (`Pin` / `PinOff`) + Hover-Expand suave:**
  - Quando desafixada, expandir no hover **empurra/alinha `<main>` junto**, mantendo todos os ícones **exatamente na mesma coordenada X/Y** (altura de rótulo de grupo fixa `h-4` mesmo quando invisível) para nunca pular ou piscar.
  - Em dispositivos menores, abre via drawer animado com Framer Motion.
- **Marca d'água de versão:** canto inferior direito (`v0.0.1 · Pré-Alpha` → `v0.10 · Alpha` → `v1.0 · Beta` → `v1.5+`).

---

## 7. Performance, Rotas, Prefetch & Skeletons
- **Proibido `Lenis`** (conflita com scroll interno de modais e tabelas).
- **Fonte única de rotas e prefetch (`src/lib/routePrefetch.ts`):**
  - Todas as páginas são carregadas via `lazy()` em um único mapa `PAGE_LOADERS`.
  - `prefetchRoute(to)` dispara no `onMouseEnter` e `onFocus` dos itens da barra lateral (troca de tela instantânea).
- **Loading Skeleton dedicado por página (`src/components/common/LoadingSkeleton.tsx`):**
  - Nunca mostrar tela branca ou texto cru `"Carregando..."`. Usar `PageSkeleton` com variante compatível (`dashboard`, `pipeline`, `grid`, `split`, `simple`) e `ToolsGridSkeleton`.
- **Code-Splitting (`vite.config.ts`):** separar `vendor-react`, `vendor-motion`, `vendor-charts`, `vendor-radix`, `vendor-icons`, `vendor-state`.

---

## 8. O Que NÃO Fazer / O Que NÃO Quebrar
1. **Não duplicar componentes ou modais** (ex.: um único modal por função; nunca criar duas cópias do mesmo tutorial ou player).
2. **Não usar `pathname.startsWith(item.to)` sem barra** (causa colisão como `/estilos-skills` ativando `/estilos`). Usar sempre `pathname === item.to || pathname.startsWith(\`${item.to}/\`)`.
3. **Não vazar dados entre workspaces/tenants/canais** (nunca usar `items[0]` como fallback quando o filtro não encontra resultado).
4. **Não deixar `console.log` solto, código morto ou imports não usados.**
5. **Não misturar lógica de negócio pesada dentro de componentes visuais** — manter `lib/`, `hooks/` e `stores/` desacoplados.

---

## 9. Checklist de Validação Obrigatório em Toda Geração
Antes de considerar qualquer entrega concluída:
- [ ] Skills em `.agents/skills/` consultadas antes de codar.
- [ ] `.\node_modules\.bin\tsc.cmd --noEmit` retornou `0`.
- [ ] `vite build` gerou chunks limpos sem avisos circulares e saiu com código `0`.
- [ ] Testado no tema **Preto (Escuro)** e **Branco (Claro)** — logos, ícones e bordas nítidos nos dois.
- [ ] Testado em **Desktop** e **Mobile** — modais sem corte de borda e sidebar sem pulo.
- [ ] Sem duplicatas, sem IA slop, sem texto seco de loading.
