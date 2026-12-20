import React from 'react';
import { motion } from 'framer-motion';
import { Skeleton } from '@/components/ui/skeleton';

const EASE = [0.22, 1, 0.36, 1] as const;

export type PageSkeletonVariant = 'dashboard' | 'pipeline' | 'grid' | 'split' | 'simple';

/**
 * Skeletons dedicados por tipo de página para entrada suave sem flash seco.
 */
export const PageSkeleton = React.memo(function PageSkeleton({
  variant = 'split',
}: {
  variant?: PageSkeletonVariant;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: EASE }}
      className="space-y-6"
      aria-busy="true"
      aria-label="Carregando conteúdo"
    >
      {/* Cabeçalho padrão */}
      <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
        <div className="space-y-2">
          <Skeleton className="h-5 w-44 rounded-md bg-secondary/75" />
          <Skeleton className="h-3.5 w-72 rounded bg-secondary/50" />
        </div>
        <Skeleton className="h-8 w-28 rounded-md bg-secondary/70" />
      </div>

      {variant === 'dashboard' && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="surface-1 p-4 space-y-2.5">
                <Skeleton className="h-3 w-24 bg-secondary/55" />
                <Skeleton className="h-6 w-20 bg-secondary/80" />
              </div>
            ))}
          </div>
          <div className="surface-1 p-5 space-y-4">
            <div className="flex justify-between">
              <Skeleton className="h-4 w-48 bg-secondary/70" />
              <Skeleton className="h-3.5 w-16 bg-secondary/50" />
            </div>
            <Skeleton className="h-56 w-full rounded-md bg-secondary/45" />
          </div>
        </>
      )}

      {variant === 'pipeline' && (
        <>
          <Skeleton className="h-11 w-full rounded-lg bg-secondary/55" />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="surface-1 p-3 space-y-3 min-h-[260px]">
                <div className="flex justify-between border-b border-border pb-2.5">
                  <Skeleton className="h-3.5 w-16 bg-secondary/75" />
                  <Skeleton className="h-4 w-6 rounded bg-secondary/60" />
                </div>
                <Skeleton className="h-20 w-full rounded-md bg-secondary/45" />
                <Skeleton className="h-20 w-full rounded-md bg-secondary/35" />
              </div>
            ))}
          </div>
        </>
      )}

      {variant === 'grid' && (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="surface-1 overflow-hidden">
              <Skeleton className="h-52 w-full rounded-none bg-secondary/50" />
              <div className="p-3 space-y-2">
                <Skeleton className="h-3.5 w-4/5 bg-secondary/75" />
                <Skeleton className="h-3 w-1/2 bg-secondary/50" />
                <Skeleton className="h-7 w-full rounded-md bg-secondary/65" />
              </div>
            </div>
          ))}
        </div>
      )}

      {variant === 'split' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5 surface-1 p-5 space-y-3">
            <Skeleton className="h-4 w-36 bg-secondary/75" />
            <Skeleton className="h-10 w-full rounded-md bg-secondary/50" />
            <Skeleton className="h-10 w-full rounded-md bg-secondary/45" />
            <Skeleton className="h-24 w-full rounded-md bg-secondary/40" />
          </div>
          <div className="lg:col-span-7 surface-1 p-5 space-y-3">
            <Skeleton className="h-4 w-44 bg-secondary/75" />
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-24 rounded-md bg-secondary/45" />
              <Skeleton className="h-24 rounded-md bg-secondary/45" />
              <Skeleton className="h-24 rounded-md bg-secondary/40" />
              <Skeleton className="h-24 rounded-md bg-secondary/40" />
            </div>
          </div>
        </div>
      )}

      {variant === 'simple' && (
        <div className="surface-1 p-6 space-y-4">
          <Skeleton className="h-4 w-52 bg-secondary/75" />
          <Skeleton className="h-3.5 w-full bg-secondary/50" />
          <Skeleton className="h-3.5 w-4/5 bg-secondary/45" />
          <Skeleton className="h-28 w-full rounded-md bg-secondary/40" />
        </div>
      )}
    </motion.div>
  );
});

export const ToolsGridSkeleton = React.memo(function ToolsGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="surface-inset px-3 py-2.5 flex items-center justify-between gap-2">
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-3.5 w-20 bg-secondary/75" />
            <Skeleton className="h-2.5 w-28 bg-secondary/45" />
          </div>
          <Skeleton className="h-4 w-4 rounded-full bg-secondary/60" />
        </div>
      ))}
    </div>
  );
});

interface CenteredLoaderProps {
  message?: string;
}

export const CenteredLoader = React.memo(function CenteredLoader({ message }: CenteredLoaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18, ease: EASE }}
      className="flex flex-col items-center justify-center gap-3 py-16 text-center"
    >
      <div className="h-6 w-6 rounded-full border-2 border-border border-t-foreground animate-spin" />
      {message && <p className="text-xs text-muted-foreground">{message}</p>}
    </motion.div>
  );
});
