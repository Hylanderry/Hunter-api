import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowUpRight, Crosshair, Database, MailCheck, Pause, Play, Users } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { PageSkeleton } from '@/components/common/LoadingSkeleton';
import { Button } from '@/components/ui/button';
import {
  useActivity,
  useCampaigns,
  useHunterHealth,
  usePipelineReport,
  useScrapeJobs,
  useScrapeStatus,
  useUpdateCampaignMutation,
} from '@/hooks/useHunterData';
import { prefetchRoute } from '@/lib/routePrefetch';
import { useStudioUIStore } from '@/stores/studioStore';

export default function PainelPage() {
  const { selectedCampaignId } = useStudioUIStore();
  const campaignsQuery = useCampaigns();
  const updateCampaign = useUpdateCampaignMutation();
  const activeCampaign = (campaignsQuery.data?.campaigns || []).find((c) => c.id === selectedCampaignId);

  const handleTogglePause = async () => {
    if (!activeCampaign) return;
    try {
      const nextPaused = !activeCampaign.paused;
      await updateCampaign.mutateAsync({ id: activeCampaign.id, patch: { paused: nextPaused } });
      toast.success(nextPaused ? 'Campanha pausada.' : 'Campanha retomada.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao alterar status da campanha');
    }
  };

  const health = useHunterHealth();
  const pipeline = usePipelineReport(selectedCampaignId);
  const status = useScrapeStatus();
  const jobs = useScrapeJobs(selectedCampaignId);
  const activity = useActivity(8);

  const nicheChartData = useMemo(() => {
    const byNiche = pipeline.data?.by_niche || {};
    return Object.entries(byNiche)
      .map(([name, total]) => ({ name: name.replace(/_/g, ' '), total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
  }, [pipeline.data]);

  const report = pipeline.data;
  const activeJobs = (jobs.data?.jobs || []).filter((j) => j.status === 'running' || j.status === 'queued');
  const recentLogs = activity.data?.entries || activity.data?.activity || activity.data?.logs || [];

  const deliverabilityEntries = useMemo(() => {
    const raw = (report as Record<string, unknown> | undefined)?.by_deliverability as Record<string, number> | undefined;
    if (!raw) return [];
    const labels: Record<string, string> = {
      deliverable: 'Prontos (Deliverable)',
      catch_all_risky: 'Catch-All (Risco)',
      unconfigured_risky: 'Sem SPF/DMARC',
      undeliverable: 'Inválidos',
      unverified: 'Não verificados',
    };
    return Object.entries(raw)
      .filter(([, count]) => count > 0)
      .map(([key, count]) => ({ key, label: labels[key] || key, count }))
      .sort((a, b) => b.count - a.count);
  }, [report]);

  if (pipeline.isLoading && !pipeline.data) {
    return <PageSkeleton variant="dashboard" />;
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-foreground">
            {activeCampaign ? `Dashboard · ${activeCampaign.name}` : 'Dashboard'}
          </h1>
          <p className="text-xs text-muted-foreground">
            {activeCampaign
              ? `Operação isolada da campanha (${activeCampaign.query}${activeCampaign.location ? ` · ${activeCampaign.location}` : ''}).`
              : 'Monitoramento em tempo real da API Hunter B2B, enriquecimento e fila de prospecção.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeCampaign && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={updateCampaign.isPending}
              onClick={handleTogglePause}
              className="h-8 gap-1.5 text-xs text-foreground"
            >
              {activeCampaign.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {activeCampaign.paused ? 'Retomar' : 'Pausar'}
            </Button>
          )}
          <Button asChild variant="outline" size="sm" className="h-8 text-xs">
            <Link to="/inicio" onMouseEnter={() => prefetchRoute('/inicio')}>
              Trocar Campanha
            </Link>
          </Button>

          <Button asChild size="sm" className="h-8 gap-1.5 text-xs">
            <Link to="/prospeccao" onMouseEnter={() => prefetchRoute('/prospeccao')}>
              <Play className="h-3.5 w-3.5" />
              Nova Prospecção
            </Link>
          </Button>
        </div>
      </header>

      {/* KPIs */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="surface-1 p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Total de Leads</span>
            <Users className="h-3.5 w-3.5" />
          </div>
          <div className="text-2xl font-semibold tracking-tight font-mono tabular-nums text-foreground">
            {report?.total_leads ?? 0}
          </div>
          <div className="text-[11px] text-muted-foreground font-mono tabular-nums">
            {report?.with_whatsapp ?? 0} com WhatsApp
          </div>
        </div>

        <div className="surface-1 p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Taxa de Enriquecimento</span>
            <Crosshair className="h-3.5 w-3.5" />
          </div>
          <div className="text-2xl font-semibold tracking-tight font-mono tabular-nums text-foreground">
            {report?.enrichment_success_rate ?? 0}%
          </div>
          <div className="text-[11px] text-muted-foreground font-mono tabular-nums">
            Score médio: {Math.round(report?.avg_lead_score ?? 0)}/100
          </div>
        </div>

        <div className="surface-1 p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>E-mails Capturados</span>
            <MailCheck className="h-3.5 w-3.5" />
          </div>
          <div className="text-2xl font-semibold tracking-tight font-mono tabular-nums text-foreground">
            {report?.with_email ?? 0}
          </div>
          <div className="text-[11px] text-muted-foreground font-mono tabular-nums">
            {report?.with_cnpj ?? 0} CNPJs vinculados
          </div>
        </div>

        <div className="surface-1 p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Jobs em Execução</span>
            <Activity className="h-3.5 w-3.5" />
          </div>
          <div className="text-2xl font-semibold tracking-tight font-mono tabular-nums text-foreground">
            {activeJobs.length}
          </div>
          <div className="text-[11px] text-muted-foreground font-mono tabular-nums">
            {status.data?.queue?.queued_count ?? 0} na fila
          </div>
        </div>
      </section>

      {/* Gráfico + Atividade recente */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="surface-1 p-5 lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-medium text-foreground">Distribuição por Nicho</h2>
              <p className="text-xs text-muted-foreground">Volume consolidado na base local</p>
            </div>
            <Link
              to="/leads"
              onMouseEnter={() => prefetchRoute('/leads')}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Ver base
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {nicheChartData.length > 0 ? (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={nicheChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <XAxis
                    dataKey="name"
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'hsl(var(--muted) / 0.35)' }}
                    contentStyle={{
                      backgroundColor: 'hsl(var(--popover))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: 'hsl(var(--foreground))',
                    }}
                  />
                  <Bar dataKey="total" fill="hsl(var(--foreground))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="surface-inset flex h-60 items-center justify-center text-xs text-muted-foreground">
              Nenhum lead segmentado registrado ainda.
            </div>
          )}
        </div>

        <div className="surface-1 p-5 lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-medium text-foreground">Atividade em Tempo Real</h2>
              <p className="text-xs text-muted-foreground">Últimos eventos do motor de scraping</p>
            </div>
            <Link
              to="/auditoria"
              onMouseEnter={() => prefetchRoute('/auditoria')}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Logs
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-2">
            {recentLogs.length > 0 ? (
              recentLogs.slice(0, 6).map((item, idx) => (
                <div
                  key={item.id || `${item.timestamp}-${idx}`}
                  className="surface-inset flex items-start justify-between gap-3 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-foreground truncate">
                      {item.type} · {item.action}
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate">
                      {item.details ? JSON.stringify(item.details) : 'Operação concluída'}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono tabular-nums text-[10px] text-muted-foreground">
                    {new Date(item.timestamp).toLocaleTimeString('pt-BR', { hour12: false })}
                  </span>
                </div>
              ))
            ) : (
              <div className="surface-inset flex h-44 flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
                <Database className="h-4 w-4" />
                <span>Sem eventos recentes</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Entregabilidade & Atalhos */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="surface-1 p-5 lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-medium text-foreground">Saúde de Entregabilidade (E-mail)</h2>
              <p className="text-xs text-muted-foreground">Classificação SMTP + MX + SPF/DMARC dos leads armazenados</p>
            </div>
            <Link
              to="/leads"
              onMouseEnter={() => prefetchRoute('/leads')}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Tabelas separadas
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {deliverabilityEntries.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {deliverabilityEntries.map((item) => (
                <div key={item.key} className="surface-inset rounded-lg p-3 space-y-1">
                  <div className="text-[11px] text-muted-foreground truncate">{item.label}</div>
                  <div className="text-lg font-semibold font-mono tabular-nums text-foreground">{item.count}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="surface-inset flex h-24 items-center justify-center text-xs text-muted-foreground">
              Nenhum dado de entregabilidade registrado ainda.
            </div>
          )}
        </div>

        <div className="surface-1 p-5 lg:col-span-5 space-y-3 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-medium text-foreground">Fluxo Rápido de Operação</h2>
            <p className="text-xs text-muted-foreground">Crie campanhas guiadas ou dispare via Gmail OAuth2</p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <Link
              to="/inicio"
              onMouseEnter={() => prefetchRoute('/inicio')}
              className="surface-inset rounded-lg p-3 hover:border-foreground/30 border border-transparent transition-colors"
            >
              <div className="text-xs font-medium text-foreground">Campanhas &amp; Etapas</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Coleta guiada em 4 passos</div>
            </Link>
            <Link
              to="/gmail"
              onMouseEnter={() => prefetchRoute('/gmail')}
              className="surface-inset rounded-lg p-3 hover:border-foreground/30 border border-transparent transition-colors"
            >
              <div className="text-xs font-medium text-foreground">Gmail &amp; Envios</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Multi-contas e cota diária</div>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
