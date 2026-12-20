# Regras de UI & UX — H-Unit - Apha Studio (`v1.0`)

## 1. Aparência de Produto (Não Self-Hosted)
- A interface deve parecer um estúdio SaaS comercial polido (referência: Linear / Vercel / Raycast).
- **Proibido na UI:** exibir caminhos internos de disco (`0-marcas/`, `4-estilos/`, `6-prontos/`, `painel.db`, `127.0.0.1:8000`, `.env`), banners promocionais no topo ou botões de depuração de agente (`API / Hermes`).

## 2. Paleta & Tipografia
- **Base OLED Monochrome + Azul Cobalto:**
  - Fundo: `#09090B` · Superfície: `#101013` · Texto: `#F4F4F5` · Destaque: `#3B82F6` · Borda: `rgba(255,255,255,0.08)`.
  - **Proibido:** verde neon (`#39FF6A`), gradientes chamativos, caixas brilhantes e `Lenis` scroll smoothing.
- **Tipografia:** `Geist` para interface + `Geist Mono` (`tabular-nums`) apenas para números, métricas, handles e códigos hexadecimais.
- **Popups (`Dialog`):** sempre centralizados, bordas `rounded-2xl`, espaçamento interno confortável (`p-6` / `px-6 py-5`), grades simétricas (sem cards órfãos na última linha).

## 3. Ícones e Plataformas (Phosphor Icons + Cores Oficiais)
- Todas as plataformas suportadas pelo Zernio usam ícones do **`@phosphor-icons/react`** com suas **cores oficiais de marca**:
  - YouTube (`#FF0000`), TikTok (`#FE2C55`), Instagram (`#E4405F`), Facebook (`#1877F2`), X / Twitter (`#F4F4F5`), LinkedIn (`#0A66C2`), Threads (`#F4F4F5`), Pinterest (`#E60023`), Reddit (`#FF4500`), Bluesky (`#1185FE`), Snapchat (`#FFFC00`), Telegram (`#26A5E4`), Discord (`#5865F2`), WhatsApp (`#25D366`), Google Business (`#4285F4`).

## 4. Fluxo de Criação de Canal & Biblioteca
- **Etapa de Estilo (sem etapa redundante "Usar estilo pronto"):**
  1. Em primeiro lugar: **Clonar um estilo** (1 a 20 links) e **Cortes de YouTubers** (`Em breve`, inibido).
  2. Logo abaixo: grade direta com **todos os estilos disponíveis**, exibindo **prévia visual** (vídeo/capa) e **nome limpo do estilo**.
- **Aviso Zernio:** sempre visível quando mais de uma plataforma for selecionada (alertando sobre o limite do plano grátis de 2 contas por plataforma e permitindo múltiplos perfis Zernio).

## 5. Profundidade Física & Padronização Universal de Cores
- **4 camadas de elevação em CSS (`src/index.css`):**
  - Nível 0 (`body`): canvas com iluminação ambiente sutil no topo derivada de `--accent`.
  - Nível 1 (`.surface-1`): cartões com highlight especular superior (`inset 0 1px 0`) + sombra externa suave.
  - Nível 2 (`.surface-2` / `.studio-control`): elevação tátil no hover + inputs com sombra interna rebaixada (`--shadow-inset`).
  - Nível 3 (`.surface-3`): popups/modais com sombra profunda multicamada.
- **Tokens universais:** todas as páginas, bordas (`border-border`), divisores (`divide-border`), superfícies secundárias (`--secondary`, `--muted`, `--popover`, `--sidebar-accent`) e popups derivam 100% da paleta ativa em `themeEngine.ts`.
- **Categorias da barra lateral:** `Estúdio` (Painel, Ideias & Pautas) · `Produção` (Produção, Acervo & Fila, Uploads) · `Canal` (Molde do Canal, Engajamento) · `Integrações` (APIs & Contas, Gateways).
