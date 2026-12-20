# Regras de Postagem Individual & SEO por Plataforma — H-Studio

> Aplicado automaticamente em `painel/frontend/src/lib/platformSeoSpecs.ts` e validado antes de cada envio para prevenir recusas da API e maximizar alcance orgânico.

| Plataforma | Título (Máx / Ideal) | Legenda (Máx) | Hashtags | Formato Ideal | Prevenção de Erros / Campo Obrigatório |
|---|---|---|---|---|---|
| **YouTube** | `100` / `≤ 60` | `5.000` | `≤ 3` | `9:16` / `16:9` | `containsSyntheticMedia: false` travado; palavra-chave nos 45 chars iniciais |
| **TikTok** | Não exige | `2.200` | `3–5` | `9:16` | `videoMadeWithAi: false`; 1ª frase otimizada para busca |
| **Instagram** | Não exige | `2.200` | `3–5` | `9:16` | `shareToFeed: true`; gancho nos primeiros 125 chars |
| **Facebook** | `255` / `≤ 70` | `5.000` | `≤ 3` | `9:16` / `16:9` | Evitar link externo direto na legenda |
| **X (Twitter)** | Não exige | `280` | `1–2` | `16:9` / `9:16` | Limite rígido de 280 chars (vídeo até 2m20s) |
| **LinkedIn** | `150` / `≤ 80` | `3.000` | `3–4` | `9:16` / `16:9` | Parágrafos curtos + `visibility: PUBLIC` |
| **Threads** | Não exige | `500` | `1` | `9:16` / `16:9` | Aceita apenas 1 tópico/tag por post |
| **Pinterest** | `100` / `≤ 65` | `500` | `≤ 3` | `9:16` | **Obrigatório:** Pasta / Board (`boardName`) |
| **Reddit** | `300` / `≤ 120` | `1.000` | `0` | `16:9` / `9:16` | **Obrigatório:** `subreddit` (`r/...`); **PROIBIDO** hashtags |
| **Bluesky** | Não exige | `300` | `1–3` | `16:9` / `9:16` | Limite rígido de 300 chars e vídeo até 60s |
| **Snapchat** | Não exige | `160` | `≤ 3` | `9:16` | Vertical `9:16` obrigatório; Spotlight até 60s |
| **Telegram** | Não exige | `1.024` | `≤ 3` | `9:16` / `16:9` | Teto de 1.024 chars para legenda de mídia |
| **Discord** | Não exige | `2.000` | `0` | `16:9` / `9:16` | Sem hashtags; informar canal alvo (`#...`) |
| **WhatsApp** | Não exige | `1.024` | `0` | `9:16` | Sem hashtags; vídeo até 60s (< 16 MB ideal) |
| **Google Business** | Não exige | `1.500` | `0` | `16:9` / `9:16` | Sem hashtags; vídeo até 30s (máx. 75 MB) |
