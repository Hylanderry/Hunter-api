import { QueryClient } from '@tanstack/react-query';

/**
 * Single Source of Truth — Chaves canônicas do React Query.
 * Regra de ouro anti-duplicação: toda tela consome os mesmos queryKeys normalizados;
 * mutações atualizam ou invalidam apenas a chave afetada.
 */
export const queryKeys = {
  snapshot: ['prisma', 'snapshot'] as const,
  channels: ['prisma', 'channels'] as const,
  styles: ['prisma', 'styles'] as const,
  ideas: ['prisma', 'ideas'] as const,
  notes: ['prisma', 'notes'] as const,
  production: ['prisma', 'production'] as const,
  uploadQueue: ['prisma', 'uploadQueue'] as const,
  engagement: ['prisma', 'engagement'] as const,
  analytics: ['prisma', 'analytics'] as const,
  skills: ['prisma', 'skills'] as const,
};

/**
 * Deduplicação determinística por `id` canônico.
 * Garante que nenhuma lista exiba itens duplicados mesmo após reconexões, imports ou refetch.
 */
export function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Map<string, T>();
  for (const item of items) {
    if (!item?.id) continue;
    seen.set(item.id, item);
  }
  return Array.from(seen.values());
}

/**
 * Upsert imutável por `id` sem duplicar registros.
 */
export function upsertById<T extends { id: string }>(items: T[], next: T): T[] {
  const exists = items.some((it) => it.id === next.id);
  if (!exists) return [next, ...items];
  return items.map((it) => (it.id === next.id ? next : it));
}

export function removeById<T extends { id: string }>(items: T[], id: string): T[] {
  return items.filter((it) => it.id !== id);
}

export const prismaQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 3,
      gcTime: 1000 * 60 * 15,
      refetchOnWindowFocus: false,
      retry: 1,
      structuralSharing: true,
    },
    mutations: {
      retry: 0,
    },
  },
});
