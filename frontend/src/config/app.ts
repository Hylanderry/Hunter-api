/**
 * Identidade do Modelo Base SaaS (Mostruário Oficial de Caixas, Animações e Fluxos).
 * Ao clonar este template para um novo SaaS, ajuste apenas este arquivo.
 */
const MAJOR = 2;
const MINOR = 0;
const PATCH = 0;

export const APP_CONFIG = {
  fullName: 'Hunter B2B · Prospecção Inteligente',
  brandTitle: 'Hunter B2B',
  major: MAJOR,
  minor: MINOR,
  patch: PATCH,
  stage: 'Self-Hosted',
  version: `${MAJOR}.${MINOR}.${PATCH}`,
  versionTag: `v${MAJOR}.${MINOR}`,
  watermark: 'v2.0 · Hunter B2B Self-Hosted',
} as const;
