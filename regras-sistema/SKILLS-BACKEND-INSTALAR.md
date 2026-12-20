# Lista de Skills para Instalar no Backend / Orquestrador — H-Studio

Todas as skills abaixo funcionam como módulos de instrução e automação usados pelo backend autônomo do H-Studio (e também por agentes externos quando conectados).

## 1. Skills Nativas de Produção de Vídeo (`.claude/skills/`)
| Skill | Função na Esteira |
|---|---|
| `prisma-marca` | Cria e padroniza `marca.json` e `marca.md` em `0-marcas/<canal>/` |
| `prisma-referencias` | Baixa referências (`yt-dlp`), destrincha frame a frame e gera `estilo.md` em `4-estilos/` |
| `prisma-motion` | Gera anúncios e motion graphics 2.5D de estúdio (Remotion + GSAP) |
| `prisma-2d` | Cria animações 2D verticais narradas com legenda palavra por palavra |
| `prisma-3d` | Cria dioramas 3D estilizados (Blender CLI + física + iluminação) |
| `prisma-reels` | Edita vídeos verticais com corte de respiros, cor HDR e cartões animados |
| `prisma-voz` | Clona voz local (VoiceStudio) ou roteia via pool ElevenLabs com timestamps |
| `prisma-som` | Mixagem completa (`-18 LUFS`), SFX, transições, trilha e validação |

## 2. Skills Oficiais do GitHub (Motion, Qualidade & Engenharia Reversa)
| Skill / Repo | Papel no Backend |
|---|---|
| `remotion-best-practices` / `remotion-captions` / `remotion-render` | Regras oficiais de composição, legendas palavra por palavra e renderização 60 fps |
| `motion-design` (`claude-motion-design`) | Curvas de easing, springs, timing e continuidade de cena sem cara de IA |
| `review-loop` | Loop automático de auto-revisão visual (folha de contato + checagem de sobreposição) |
| `humanizer` (`blader/humanizer`) | Remove vícios de texto de IA em roteiros, títulos, legendas e interface |
| `impeccable` + `taste-skill` + `anti-slop-design` | Padrão visual limpo de UI/UX, tipografia e Landing Pages |
| `superpowers` (`obra/superpowers`) | Disciplina de planejamento, debug científico e verificação antes de concluir |
| `craft-anything` + `rea-*` | Engenharia reversa estruturada de fluxos, sites e padrões de referência |

## 3. Skills de Crescimento, Outliers & SEO YouTube
| Skill | Papel no H-Studio |
|---|---|
| `yt-viral` / `niche-finder` / `niche-validator` | Busca de Outliers filtrados pelo nicho exato do canal |
| `yt-package` / `title-formulas` / `thumbnail-concepts` | Títulos de alto CTR + conceitos de capa sem duplicar texto |
| `yt-seo` / `yt-chapters` / `yt-shorts` | Descrições, tags por plataforma, capítulos e cortes |
| `yt-retention` / `yt-comment` | Análise de retenção e respostas na aba **Comunidade** |
