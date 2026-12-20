# Catálogo Completo de Estilos — H-Studio (`4-estilos/`)

Este documento consolida todos os estilos visuais reais validados no workspace para geração, renderização e clonagem no H-Studio (sem nomes de criadores originais e pronto para GitHub).

## 1. Estilos Validados em `4-estilos/`

| ID da Pasta | Nome no H-Studio | Formato | Resolução / FPS | Motor de Render | Prévia MP4 Real |
|---|---|---|---|---|---|
| `comentario-viral-cultura-pop` | Comentário Viral & Cultura Pop | `9:16` | `1080 × 1920 · 60 fps` | Remotion + FFmpeg + Whisper | Sim |
| `explicador-3d-tatico` | Explicador 3D Tático | `9:16` | `1080 × 1920 · 60 fps` | Blender / 3D + Remotion + FFmpeg | Sim |
| `motion-editorial-2-5d` | Motion Editorial 2.5D | `9:16` | `1080 × 1920 · 60 fps` | GSAP / Motion Engine + Remotion + FFmpeg | Sim |
| `opiniao-editorial-longo` | Opinião Editorial Longo | `16:9` | `1920 × 1080 · 60 fps` | Remotion + FFmpeg + Whisper | Sim |
| `terror-depois-das-onze` | Suspense Ilustrado 2D | `9:16` | `1080 × 1920 · 60 fps` | Ilustração 2D + Remotion + FFmpeg | Sim |

## 2. Estrutura Obrigatória de Cada Estilo
```text
4-estilos/<id-do-estilo>/
├── estilo.md                  # Regras de ritmo, cortes, cores, tipografia, áudio e SFX
├── referencias/
│   ├── preview-*.mp4          # Vídeo de prévia real usado no H-Studio (mutado por padrão)
│   ├── folha.jpg              # Folha de contato frame a frame
│   ├── audio/                 # Voz e SFX separados para referência de mixagem (-18 LUFS)
│   └── miniaturas/            # Capas analisadas + indice.md
└── templates/                 # Composições base (Remotion / Blender / Motion)
```

## 3. Dependências Instaladas Automaticamente por Estilo
- **`yt-dlp`**: download de vídeos de referência (YouTube, Instagram, TikTok e +1.000 sites).
- **`FFmpeg`**: composição de vídeo, normalização de áudio (`-18 LUFS`) e renderização em `60 fps`.
- **`Node.js + Remotion`**: legendas palavra por palavra, cortes dinâmicos e motion graphics.
- **`Whisper / Alinhador`**: timestamps exatos por palavra para sincronização de legendas e SFX.
- **`Blender / Motor 3D`** *(estilos 3D)*: dioramas táteis, física e iluminação em camadas.

## 4. Esteira Padrão de Produção (5 Etapas)
1. **Roteiro:** gancho nos primeiros 2s, estrutura de retenção e marcação de pausas/SFX.
2. **Voz:** narração via pool ElevenLabs (rotação otimizada de até 10 contas) ou módulo Áudio local.
3. **Edição:** cortes no ritmo do estilo, elementos sem sobreposição e legendas sincronizadas.
4. **Render:** exportação em `60 fps`, validação automática (`validar_video.py`) e envio para `6-prontos/<canal>/`.
5. **Thumbnail:** geração no padrão visual do canal (`0-marcas/<canal>/miniaturas/`) + `containsSyntheticMedia: false`.
