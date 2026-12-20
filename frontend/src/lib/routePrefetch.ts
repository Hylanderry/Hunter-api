import { ComponentType, lazy } from 'react';

type ModuleLoader = () => Promise<{ default: ComponentType<any> }>;

/**
 * Fonte única de importação dinâmica de todas as páginas do Hunter B2B.
 * Elimina duplicação entre rotas e pré-carregamento (prefetch) na barra lateral.
 */
export const PAGE_LOADERS = {
  '/inicio': () => import('@/pages/InicioPage'),
  '/painel': () => import('@/pages/PainelPage'),
  '/prospeccao': () => import('@/pages/ProspeccaoPage'),
  '/jobs': () => import('@/pages/JobsFilaPage'),
  '/leads': () => import('@/pages/LeadsPage'),
  '/gmail': () => import('@/pages/GmailPage'),
  '/followup': () => import('@/pages/FollowUpPage'),
  '/ia': () => import('@/pages/AgentesIaPage'),
  '/segmentos': () => import('@/pages/SegmentosPage'),
  '/auditoria': () => import('@/pages/AuditoriaPage'),
  '/documentacao': () => import('@/pages/DocumentacaoPage'),
  '/ajuda': () => import('@/pages/AjudaPage'),
  '/configuracoes': () => import('@/pages/ConfiguracoesPage'),
} as const satisfies Record<string, ModuleLoader>;

export const LazyPages = {
  InicioPage: lazy(PAGE_LOADERS['/inicio']),
  PainelPage: lazy(PAGE_LOADERS['/painel']),
  ProspeccaoPage: lazy(PAGE_LOADERS['/prospeccao']),
  JobsFilaPage: lazy(PAGE_LOADERS['/jobs']),
  LeadsPage: lazy(PAGE_LOADERS['/leads']),
  GmailPage: lazy(PAGE_LOADERS['/gmail']),
  FollowUpPage: lazy(PAGE_LOADERS['/followup']),
  AgentesIaPage: lazy(PAGE_LOADERS['/ia']),
  SegmentosPage: lazy(PAGE_LOADERS['/segmentos']),
  AuditoriaPage: lazy(PAGE_LOADERS['/auditoria']),
  DocumentacaoPage: lazy(PAGE_LOADERS['/documentacao']),
  AjudaPage: lazy(PAGE_LOADERS['/ajuda']),
  ConfiguracoesPage: lazy(PAGE_LOADERS['/configuracoes']),
};

const prefetched = new Set<string>();

/**
 * Pré-carrega o chunk da rota ao passar o mouse ou focar um item do menu.
 */
export function prefetchRoute(route: string): void {
  const key = route in PAGE_LOADERS ? (route as keyof typeof PAGE_LOADERS) : null;
  if (!key || prefetched.has(key)) return;
  prefetched.add(key);
  PAGE_LOADERS[key]().catch(() => {
    prefetched.delete(key);
  });
}
