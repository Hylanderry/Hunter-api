import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { Activity, Ban, CheckCircle2, Clock, Play, RefreshCw, RotateCcw, Zap } from 'lucide-react';
import { PageSkeleton } from '@/components/common/LoadingSkeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  useCampaigns,
  useCancelJobMutation,
  useCreateJobMutation,
  useScrapeJobs,
} from '@/hooks/useHunterData';
import { useStudioUIStore } from '@/stores/studioStore';
import type { ScrapeJob } from '@/types/hunter';

export default function JobsFilaPage() {
  const { selectedCampaignId } = useStudioUIStore();
  const campaignsQuery = useCampaigns();
  const activeCampaign = (campaignsQuery.data?.campaigns || []).find((c) => c.id === selectedCampaignId);
  const jobsQuery = useScrapeJobs(selectedCampaignId);
  const cancelJob = useCancelJobMutation();
  const createJob = useCreateJobMutation();

  if (jobsQuery.isLoading && !jobsQuery.data) {
    return <PageSkeleton variant="pipeline" />;
  }

  const jobs = jobsQuery.data?.jobs || [];
  const runningCount = jobs.filter((j) => j.status === 'running').length;
  const queuedCount = jobs.filter((j) => j.status === 'queued').length;
  const completedCount = jobs.filter((j) => j.status === 'completed').length;
  const totalCreated = jobs.reduce((acc, j) => acc + Number(j.progress?.created ?? 0), 0);

  const handleCancel = async (id: string) => {
    try {
      await cancelJob.mutateAsync(id);
      toast.success(`Job ${id} cancelado.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao cancelar job');
    }
  };

  const handleRunCampaignNow = async () => {
    if (!activeCampaign) return;
    try {
      const res = await createJob.mutateAsync({
        campaignId: activeCampaign.id,
        query: activeCampaign.query || activeCampaign.name,
        location: activeCampaign.location || '',
        niche: activeCampaign.niche,
        maxResults: activeCampaign.limit || 30,
        sources: activeCampaign.sources || ['google_maps', 'serp_dorks'],
        enrichWebsites: activeCampaign.enrich_websites !== false,
        validateEmails: activeCampaign.validate_emails !== false,
      });
      toast.success(`Coleta automática ${res.job?.id || ''} iniciada.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao iniciar coleta');
    }
  };

  const handleRerunJob = async (job: ScrapeJob) => {
    try {
      const res = await createJob.mutateAsync({
        campaignId: selectedCampaignId || job.config?.campaignId || null,
        query: job.config?.query || activeCampaign?.query || 'Busca segmentada',
        location: job.config?.location || activeCampaign?.location || '',
        niche: job.config?.niche ?? activeCampaign?.niche ?? null,
        maxResults: job.config?.maxResults || 25,
        sources: job.config?.sources || ['google_maps', 'serp_dorks'],
        enrichWebsites: true,
        validateEmails: true,
      });
      toast.success(`Job ${res.job?.id || ''} reenfileirado.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao reexecutar job');
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight text-foreground">
              {activeCampaign ? `Jobs · ${activeCampaign.name}` : 'Jobs & Fila em Tempo Real'}
            </h1>
            {runningCount > 0 && (
              <Badge variant="default" className="font-mono text-[10px]">
                Ao vivo · 2s
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Orquestração automatizada de descoberta, crawl de páginas, CNPJ e validação SMTP em tempo real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => jobsQuery.refetch()}
            className="h-8 gap-1.5 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Atualizar
          </Button>
          {activeCampaign && (
            <Button
              size="sm"
              variant="secondary"
              disabled={createJob.isPending}
              onClick={handleRunCampaignNow}
              className="h-8 gap-1.5 text-xs"
            >
              <Zap className="h-3.5 w-3.5" />
              Disparar Campanha
            </Button>
          )}
          <Button asChild size="sm" className="h-8 gap-1.5 text-xs">
            <Link to="/prospeccao">
              <Play className="h-3.5 w-3.5" />
              Novo Job
            </Link>
          </Button>
        </div>
      </header>

      {/* Resumo de Fila */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="surface-1 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Em Execução</span>
            <Activity className="h-3.5 w-3.5" />
          </div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">{runningCount}</div>
        </div>
        <div className="surface-1 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Na Fila</span>
            <Clock className="h-3.5 w-3.5" />
          </div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">{queuedCount}</div>
        </div>
        <div className="surface-1 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Concluídos</span>
            <CheckCircle2 className="h-3.5 w-3.5" />
          </div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">{completedCount}</div>
        </div>
        <div className="surface-1 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Leads Criados</span>
            <Zap className="h-3.5 w-3.5" />
          </div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">{totalCreated}</div>
        </div>
      </section>

      {jobs.length === 0 ? (
        <div className="surface-1 rounded-xl flex flex-col items-center justify-center gap-3 p-10 text-center">
          <Activity className="h-6 w-6 text-muted-foreground" />
          <div className="text-sm font-medium text-foreground">Nenhum job executado nesta campanha</div>
          <p className="text-xs text-muted-foreground max-w-sm">
            Dispare a coleta da campanha acima ou configure uma busca personalizada na aba de Prospecção.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => {
            const p = job.progress || {};
            const pct = Math.min(100, Math.max(0, Number(p.percent ?? (job.status === 'completed' ? 100 : 0))));
            const isActive = job.status === 'running' || job.status === 'queued';

            return (
              <div key={job.id} className="surface-1 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {job.config?.query || 'Busca segmentada'}
                      </span>
                      {job.config?.location && (
                        <span className="text-xs text-muted-foreground">· {job.config.location}</span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-muted-foreground">
                      ID: {job.id} · Fase: {p.phase || job.status}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="surface-inset px-2.5 py-1 rounded text-[11px] font-mono uppercase">
                      {job.status}
                    </span>
                    {isActive ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCancel(job.id)}
                        disabled={cancelJob.isPending}
                        className="h-7 gap-1 text-xs"
                      >
                        <Ban className="h-3 w-3" />
                        Cancelar
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRerunJob(job)}
                        disabled={createJob.isPending}
                        className="h-7 gap-1 text-xs"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Reexecutar
                      </Button>
                    )}
                  </div>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full bg-foreground transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums sm:grid-cols-5">
                  <div className="surface-inset px-2.5 py-1.5 rounded">Descobertos: {p.discovered ?? 0}</div>
                  <div className="surface-inset px-2.5 py-1.5 rounded">Processados: {p.processed ?? 0}</div>
                  <div className="surface-inset px-2.5 py-1.5 rounded">Criados: {p.created ?? 0}</div>
                  <div className="surface-inset px-2.5 py-1.5 rounded">Duplicados: {p.duplicates ?? 0}</div>
                  <div className="surface-inset px-2.5 py-1.5 rounded">Filtrados: {p.filtered_out ?? 0}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
