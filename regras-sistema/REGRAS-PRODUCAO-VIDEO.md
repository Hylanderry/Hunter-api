# Regras de Produção de Vídeo & Engenharia Reversa — H-Unit Studio

1. **Engenharia Reversa de Referências:** ao clonar um estilo, aceitar de 1 a 20 links (mínimo 1; alertar quando menos de 5 vídeos, recomendando 5+ vídeos do mesmo criador). Baixar via `yt-dlp`, destrinchar frame a frame, separar voz/trilha/SFX e catalogar thumbnails.
2. **Qualidade de Vídeo e Áudio:**
   - Renderização limpa em 60 fps (`1080×1920` para 9:16 ou `1920×1080` para 16:9).
   - Voz natural sem artefatos robóticos (ElevenLabs v3/v4 ou fluxo aprovado), normalizada em `-16` a `-18 LUFS`.
   - `containsSyntheticMedia: false` travado em todos os envios.
3. **Validação Antes de Entregar:** conferir enquadramento, sobreposição de texto/elementos e sincronização de áudio/SFX antes de mover para a fila de publicação.
