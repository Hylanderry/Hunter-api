# Regra Absoluta: Motores Reais, Assets Reais, Iluminação, Física e Áudio/SFX por Estilo

> **Validade:** Permanente em todo o H-Studio (`4-estilos/`, `0-marcas/<canal>/`, `painel/`).

## 1. Proibição de "Atalhos de SVG Genérico"
- **NUNCA** simular 3D real (*Zack D. Films*, *Jared Owen*, *Fern*, *LEMMiNO*) com `<circle>`, `<rect>` ou gradiente radial em SVG.
- **NUNCA** simular ilustração vetorial complexa (*Kurzgesagt*, *Terror 2D*, *Épico*) com formas geométricas primitivas feitas à mão em 10 linhas de código.
- Se um estilo exige motor 3D, física ou camadas de arte ilustradas, o sistema **deve instalar o motor correto primeiro** e carregar **assets reais** da pasta `4-estilos/<estilo>/assets/`.

## 2. Estrutura Obrigatória Separada por Estilo (`4-estilos/<estilo>/`)
Todo estilo na biblioteca DEVE conter seus próprios arquivos isolados:
1. `motor.json` — motor exato (`three-webgl`, `blender-python`, `remotion-2d-rig`, `remotion-layered-art`, `remotion-motion`), pacotes npm/binários exigidos e links GitHub para reinstalação.
2. `estilo.md` — resumo executivo, público, ritmo e `/comando` do estilo.
3. `regras-iluminacao.md` — direção de luz, temperatura de cor, sombras de contato, neblina volumétrica, *bloom*, contraste e paleta travada por ato.
4. `regras-fisica-camera.md` — gravidade, rig articular (IK/FK), colisões (`cannon-es`), *squash-and-stretch*, distância focal da lente (`24mm`/`35mm`/`50mm`/`85mm`) e curvas de câmera.
5. `regras-assets.md` — pipeline exato de criação/busca de assets (modelos `.glb` CC0, texturas PBR, camadas PNG transparentes geradas em alta resolução, fontes e sprites) armazenados em `assets/`.
6. `regras-audio-sfx.md` — mapa de áudio extraído das referências, SFX obrigatórios por ação (erro ≤ 2 quadros), LUFS e trilha/bed permitido.
7. `assets/` — pasta isolada com `.glb`, texturas, PNGs em camadas e materiais daquele estilo.
8. `referencias/` — 5 vídeos reais baixados via `yt-dlp`, `miniaturas/`, `audio/`, `sfx/` e `frames/`.

## 3. Regra de Fidelidade na Geração
Antes de gerar qualquer vídeo de um canal:
1. Ler os 6 arquivos da pasta do estilo (`motor.json` + 5 `.md`) + as skills em `0-marcas/<canal>/skills-ativas/`.
2. Verificar se o motor exigido em `motor.json` está instalado. Se faltar, instalar antes de renderizar.
3. Acrescentar apenas elementos, SFX e movimentos que estejam **estritamente dentro dos parâmetros daquele estilo**.
4. **Assistir ao render final** (vídeo + contact sheet) e comparar honestamente com `referencias/` antes de aprovar.
