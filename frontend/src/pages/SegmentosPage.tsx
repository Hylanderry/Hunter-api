import { Layers } from 'lucide-react';
import { PageSkeleton } from '@/components/common/LoadingSkeleton';
import { usePresets } from '@/hooks/useHunterData';

export default function SegmentosPage() {
  const presets = usePresets();

  if (presets.isLoading && !presets.data) {
    return <PageSkeleton variant="grid" />;
  }

  const niches = presets.data?.niches || [];
  const categories = presets.data?.system_categories || {};

  return (
    <div className="space-y-6">
      <header className="border-b border-border pb-4">
        <h1 className="text-lg font-semibold tracking-tight text-foreground">Segmentos & Assinaturas</h1>
        <p className="text-xs text-muted-foreground">
          Presets de nichos B2B e catálogo de sistemas/tecnologias detectadas pelo crawler.
        </p>
      </header>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {niches.map((niche) => (
          <div key={niche.id} className="surface-1 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-foreground">{niche.name}</span>
              <Layers className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
            <div className="text-[11px] font-mono text-muted-foreground">{niche.id}</div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {(niche.keywords || []).slice(0, 6).map((kw) => (
                <span key={kw} className="surface-inset px-2 py-0.5 text-[10px]">
                  {kw}
                </span>
              ))}
            </div>
          </div>
        ))}
      </section>

      {Object.keys(categories).length > 0 && (
        <section className="surface-1 p-5 space-y-4">
          <h2 className="text-sm font-medium text-foreground">Categorias de Tecnologias Detectadas</h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {Object.entries(categories).map(([cat, items]) => (
              <div key={cat} className="surface-inset p-3.5 space-y-2">
                <div className="text-xs font-mono font-semibold text-foreground">{cat}</div>
                <div className="flex flex-wrap gap-1.5">
                  {items.slice(0, 12).map((item) => (
                    <span key={item} className="surface-2 px-2 py-0.5 text-[11px]">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
