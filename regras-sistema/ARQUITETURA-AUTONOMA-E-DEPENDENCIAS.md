# Arquitetura Autônoma (Localhost sem IDE) & Dependências do PC — H-Studio

## 1. Como o H-Studio funciona 100% autônomo em `localhost` (sem abrir IDE ou Agente)

Sim — é **100% possível** operar o H-Studio inteiro apenas pelo navegador (`http://127.0.0.1:5173`), sem depender de IDE, Claude Code, Antigravity ou Hermes abertos:

1. **Orquestrador interno no Backend (`painel/backend/`):**
   - O servidor Node 22 gerencia a fila da **Esteira**, a **Agenda automática** e o disparo de processos locais (`child_process`).
2. **IA interna por API ou local (módulo `Canal → IA`):**
   - O backend chama diretamente uma API configurada pelo usuário (**Gemini API**, **OpenAI**, **Anthropic**, **OpenRouter**) ou **Ollama local** rodando no próprio PC.
   - A IA gera: roteiro, marcação de pausas/SFX, composição de cena (Remotion / HTML / Blender), títulos, descrições, tags por rede e prompts de thumbnail.
3. **Voz e clonagem interna:**
   - **Nuvem:** rotação otimizada no pool de até 10 contas **ElevenLabs** (já implementado).
   - **Local (sem custo de API):** **VoiceStudio / Chatterbox / F5-TTS** rodando via Python/`uv` no PC do usuário.
4. **Renderização e validação locais:**
   - Executa `Remotion` + `FFmpeg` + `Whisper` (e `Blender` nos estilos 3D), roda validação automática de áudio/vídeo e grava o `.mp4` final direto em `6-prontos/<canal>/`.
5. **Publicação automática:**
   - Posta e agenda diretamente via **Zernio API** e/ou **YouTube Data API v3** (`containsSyntheticMedia: false`).

---

## 2. Lista completa de dependências instaladas no PC

### Núcleo obrigatório (todos os canais)
| Ferramenta | Função no H-Studio |
|---|---|
| **Node.js 22+** | Backend local (`node:sqlite`), frontend e motor Remotion |
| **Python 3.11+ & `uv`** | Scripts de análise, Whisper, clonagem de voz e automações |
| **FFmpeg & FFprobe** | Corte, composição, normalização de voz (`-18 LUFS`), mix de SFX e render 60 fps |
| **yt-dlp** | Download de vídeos e thumbnails de referência (YouTube, Instagram, TikTok e +1.000 sites) |
| **Remotion** | Motor principal de motion graphics, legendas palavra por palavra e composição 9:16 / 16:9 |

### Áudio, Voz & Clonagem
| Ferramenta | Função no H-Studio |
|---|---|
| **Whisper / WhisperX (ou faster-whisper)** | Alinhamento exato palavra por palavra (timestamps para legendas e SFX) |
| **Demucs (ou Spleeter)** | Separação de voz, trilha e SFX dos vídeos de referência baixados |
| **VoiceStudio / F5-TTS / Chatterbox** *(opcional local)* | Clonagem de voz offline no PC (alternativa grátis à ElevenLabs) |
| **Earshot** *(opcional)* | Validação auditiva e conferência de mixagem |

### Visual 3D, Motion & Engenharia Reversa (REA / Craft Anything adaptado)
| Ferramenta | Função no H-Studio |
|---|---|
| **Blender 4.x (CLI headless)** *(estilos 3D)* | Dioramas 3D estilizados, iluminação, câmera e render em camadas |
| **Playwright / Chromium** | Renderização headless de cenas web/GSAP e captura/clonagem de Landing Pages |
| **Pipeline REA / Craft Anything adaptado** | Scripts locais (`destrinchar_canal.py`, `ler_padroes.py`, `validar_video.py`) que extraem estrutura frame a frame, ritmo de cortes, paleta, tipografia, SFX e layout de sites/vídeos para clonar o *jeito de fazer* em `4-estilos/` e `Landing Pages` sem copiar conteúdo protegido |
