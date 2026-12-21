import { useState } from 'react';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { Activity, Ban, CheckCircle2, Clock, Pause, Play, RefreshCw, RotateCcw, Trash2, Zap } from 'lucide-react';
import { PageSkeleton } from '@/components/common/LoadingSkeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  useCampaigns,
  useCancelJobMutation,
  useCreateJobMutation,
  useCrons,
  useScrapeJobs,
} from '@/hooks/useHunterData';
import { hunterApi } from '@/lib/hunterApi';
import { useStudioUIStore } from '@/stores/studioStore';
import type { CronTask, ScrapeJob } from '@/types/hunter';

export default function JobsFilaPage() {
  const { selectedCampaignId } = useStudioUIStore();
  const campaignsQuery = useCampaigns();
  const activeCampaign = (campaignsQuery.data?.campaigns || []).find((c) => c.id === selectedCampaignId);
  const jobsQuery = useScrapeJobs(selectedCampaignId);
  const cronsQuery = useCrons(selectedCampaignId);
  const cancelJob = useCancelJobMutation();
  const createJob = useCreateJobMutation();
  const [cronActionId, setCronActionId] = useState<string | null>(null);

  if (jobsQuery.isLoading && !jobsQuery.data) {
    return <PageSkeleton variant="pipeline" />;
  }

  const jobs = jobsQuery.data?.jobs || [];
  const crons = cronsQuery.data?.crons || [];
  const runningCount = jobs.filter((j) => j.status === 'running').length;
  const queuedCount = jobs.filter((j) => j.status === 'queued').length;
  const completedCount = jobs.filter((j) => j.status === 'completed').length;
  const totalCreated = jobs.reduce((acc, j) => acc + Number(j.stats?.created ?? j.progress?.created ?? 0), 0);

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
        maxResults: activeCampaign.limit || 50,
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
        maxResults: job.config?.maxResults || 50,
        sources: job.config?.sources || ['google_maps', 'serp_dorks'],
        enrichWebsites: true,
        validateEmails: true,
      });
      toast.success(`Job ${res.job?.id || ''} reenfileirado.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao reexecutar job');
    }
  };

  const handleQuickCreateCron = async (type: 'collect' | 'enrich_ai') => {
    try {
      await hunterApi.createCron({
        campaign_id: selectedCampaignId || null,
        name:
          type === 'collect'
            ? `Coleta Automática · ${activeCampaign?.name || 'Geral'}`
            : `Enriquecimento + Memória IA · ${activeCampaign?.name || 'Geral'}`,
        type,
        interval_minutes: type === 'collect' ? 60 : 30,
        query: activeCampaign?.query || '',
        location: activeCampaign?.location || '',
        niche: activeCampaign?.niche || null,
        maxResults: 0,
      });
      cronsQuery.refetch();
      toast.success('Cron criado com sucesso.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao criar cron');
    }
  };

  const handleToggleCron = async (cron: CronTask) => {
    setCronActionId(cron.id);
    try {
      await hunterApi.updateCron(cron.id, { active: !cron.active });
      cronsQuery.refetch();
      toast.success(cron.active ? 'Cron pausado.' : 'Cron ativado.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao atualizar cron');
    } finally {
      setCronActionId(null);
    }
  };

  const handleRunCronNow = async (cron: CronTask) => {
    setCronActionId(cron.id);
    try {
      const res = await hunterApi.runCronNow(cron.id);
      cronsQuery.refetch();
      jobsQuery.refetch();
      toast.success(res.cron.last_summary || 'Cron executado.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao executar cron');
    } finally {
      setCronActionId(null);
    }
  };

  const handleDeleteCron = async (id: string) => {
    setCronActionId(id);
    try {
      await hunterApi.deleteCron(id);
      cronsQuery.refetch();
      toast.success('Cron removido.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao remover cron');
    } finally {
      setCronActionId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight text-foreground">
              {activeCampaign ? `Jobs & Crons · ${activeCampaign.name}` : 'Jobs, Fila & Crons'}
            </h1>
            {runningCount > 0 && (
              <Badge variant="default" className="font-mono text-[10px]">
                Ao vivo · 2s
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Orquestração automatizada anti-duplicação, enriquecimento, memória de longa duração e fila em tempo real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              jobsQuery.refetch();
              cronsQuery.refetch();
            }}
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

      {/* Crons Automatizados */}
      <section className="surface-1 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-foreground">Crons Automatizados (Coleta &amp; Enriquecimento + IA)</h2>
            <p className="text-xs text-muted-foreground">
              Evitam duplicação automaticamente, detectam cidades esgotadas e alimentam a memória de longa duração dos leads.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => handleQuickCreateCron('collect')} className="h-7 text-xs gap-1">
              <Clock className="h-3 w-3" /> + Cron Coleta
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleQuickCreateCron('enrich_ai')} className="h-7 text-xs gap-1">
              <Zap className="h-3 w-3" /> + Cron Enriquecimento IA
            </Button>
          </div>
        </div>

        {crons.length === 0 ? (
          <div className="surface-inset rounded-lg p-5 text-center text-xs text-muted-foreground">
            Nenhum cron configurado nesta campanha. Crie acima para automatizar coleta contínua e enriquecimento com memória longa.
          </div>
        ) : (
          <div className="space-y-2">
            {crons.map((c) => (
              <div key={c.id} className="surface-inset rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground truncate">{c.name}</span>
                    <Badge variant={c.active ? 'default' : 'outline'} className="font-mono text-[10px]">
                      {c.active ? 'ativo' : 'pausado'} · {c.interval_minutes}m
                    </Badge>
                  </div>
                  <div className="text-[11px] font-mono text-muted-foreground truncate">
                    {c.last_summary || 'Aguardando primeira execução'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={cronActionId === c.id}
                    onClick={() => handleRunCronNow(c)}
                    className="h-7 px-2.5 text-[11px] gap-1"
                  >
                    <Play className="h-3 w-3" /> Executar
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={cronActionId === c.id}
                    onClick={() => handleToggleCron(c)}
                    className="h-7 px-2 text-[11px]"
                  >
                    {c.active ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={cronActionId === c.id}
                    onClick={() => handleDeleteCron(c.id)}
                    className="h-7 px-2 text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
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
            const st = job.stats || {};
            const pct = Math.min(100, Math.max(0, Number(job.progress_pct ?? p.percent ?? (job.status === 'completed' ? 100 : 0))));
            const isActive = job.status === 'running' || job.status === 'queued';
            const jobQuery = job.query || job.config?.query || 'Busca segmentada';
            const jobLocation = job.location || job.config?.location;
            const discovered = st.discovered ?? p.discovered ?? 0;
            const processed = st.analyzed ?? p.processed ?? 0;
            const created = st.created ?? p.created ?? 0;
            const duplicates = st.duplicates_filtered ?? p.duplicates ?? 0;
            const filtered = st.filtered_out_by_segment ?? p.filtered_out ?? 0;

            return (
              <div key={job.id} className="surface-1 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-foreground">
                        {jobQuery}
                      </span>
                      {jobLocation && (
                        <span className="text-xs text-muted-foreground">· {jobLocation}</span>
                      )}
                      {job.exhaustion_state === 'city_exhausted' && (
                        <Badge variant="outline" className="font-mono text-[10px]">
                          Cidade esgotada
                        </Badge>
                      )}
                      {job.exhaustion_state === 'segmentation_too_strict' && (
                        <Badge variant="outline" className="font-mono text-[10px]">
                          Segmentação restrita
                        </Badge>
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
                  <div className="surface-inset px-2.5 py-1.5 rounded">Descobertos: {discovered}</div>
                  <div className="surface-inset px-2.5 py-1.5 rounded">Processados: {processed}</div>
                  <div className="surface-inset px-2.5 py-1.5 rounded">Criados: {created}</div>
                  <div className="surface-inset px-2.5 py-1.5 rounded">Duplicados: {duplicates}</div>
                  <div className="surface-inset px-2.5 py-1.5 rounded">Filtrados: {filtered}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
