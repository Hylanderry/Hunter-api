import { toast } from 'sonner';
import { RefreshCw, Trash2 } from 'lucide-react';
import { PageSkeleton } from '@/components/common/LoadingSkeleton';
import { Button } from '@/components/ui/button';
import { useActivity } from '@/hooks/useHunterData';
import { hunterApi } from '@/lib/hunterApi';

export default function AuditoriaPage() {
  const activity = useActivity(80);

  if (activity.isLoading && !activity.data) {
    return <PageSkeleton variant="simple" />;
  }

  const logs = activity.data?.entries || activity.data?.activity || activity.data?.logs || [];

  const handleClearCache = async () => {
    try {
      await hunterApi.clearCache();
      toast.success('Cache da API limpo.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao limpar cache');
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-foreground">Auditoria & Logs</h1>
          <p className="text-xs text-muted-foreground">
            Histórico operacional em tempo real da API Hunter B2B.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => activity.refetch()} className="h-8 gap-1.5 text-xs">
            <RefreshCw className="h-3.5 w-3.5" />
            Atualizar
          </Button>
          <Button variant="outline" size="sm" onClick={handleClearCache} className="h-8 gap-1.5 text-xs">
            <Trash2 className="h-3.5 w-3.5" />
            Limpar Cache
          </Button>
        </div>
      </header>

      <div className="surface-1 divide-y divide-border/60">
        {logs.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">Nenhum registro encontrado.</div>
        ) : (
          logs.map((item, idx) => (
            <div key={item.id || `${item.timestamp}-${idx}`} className="flex items-start justify-between gap-4 p-3.5 text-xs">
              <div className="min-w-0 space-y-0.5">
                <div className="font-medium text-foreground">
                  {item.type} · <span className="font-mono">{item.action}</span>
                </div>
                {item.details && (
                  <div className="font-mono text-[11px] text-muted-foreground break-all">
                    {JSON.stringify(item.details)}
                  </div>
                )}
              </div>
              <span className="shrink-0 font-mono tabular-nums text-[11px] text-muted-foreground">
                {new Date(item.timestamp).toLocaleString('pt-BR')}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
