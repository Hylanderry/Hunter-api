import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Users,
  MagnifyingGlass,
  Megaphone,
  WhatsappLogo,
  ArrowUpRight,
  Sparkle,
  TrendUp,
  Clock,
  ClockCountdown,
  Fire,
} from '@phosphor-icons/react'
import { hunterApi, queryKeys } from '@/lib/api'
import { PageHeader } from '@/components/ui/page-header'
import { LeadStatusBadge, PriorityBadge } from '@/components/ui/status-badge'
import { formatDate } from '@/lib/utils'

export default function DashboardPage() {
  const { data: pipeline, isLoading: loadingPipeline } = useQuery({
    queryKey: queryKeys.pipeline,
    queryFn: hunterApi.getPipelineReport,
  })

  const { data: jobsData, isLoading: loadingJobs } = useQuery({
    queryKey: queryKeys.jobs,
    queryFn: () => hunterApi.getScrapeJobs(20),
  })

  const { data: leadsData, isLoading: loadingLeads } = useQuery({
    queryKey: queryKeys.leads({ limit: 6 }),
    queryFn: () => hunterApi.getLeads({ limit: 6 }),
  })

  const loading = loadingPipeline || loadingJobs || loadingLeads
  const recentLeads = [...(leadsData?.leads ?? [])].reverse()
  const totalJobs = jobsData?.jobs?.length ?? 0
  const hotLeadsCount = pipeline?.leads_by_priority?.hot ?? 0
  const topTechnologies = Object.entries(pipeline?.top_technologies ?? {}).slice(0, 8)
  const topOpportunities = Object.entries(pipeline?.top_opportunities ?? {}).slice(0, 6)

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Operacional"
        subtitle="Conectado à Hunter API"
        title="Painel de Prospecção"
        description="Acompanhe leads capturados, taxa de enriquecimento, tecnologias detectadas e tarefas do scraper."
        actions={
          <Link to="/app/hunter" className="btn btn-primary btn-md gap-2 shadow-lg shadow-primary/20">
            <Sparkle size={18} weight="fill" />
            <span>Nova Busca Hunter</span>
          </Link>
        }
      />

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Total de Leads</span>
            <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center">
              <Users size={20} />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-text">{loading ? '...' : pipeline?.total_leads ?? 0}</span>
            <span className="text-xs text-success flex items-center gap-0.5 font-medium">
              <TrendUp size={14} /> {pipeline?.enrichment_success_rate ?? 0}% enriq.
            </span>
          </div>
          <p className="text-[11px] text-text-muted">Leads salvos com dedup automático</p>
        </div>

        <div className="glass-panel p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Buscas Hunter</span>
            <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center">
              <MagnifyingGlass size={20} />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-text">{loading ? '...' : totalJobs}</span>
            <span className="text-xs text-text-muted">Jobs</span>
          </div>
          <p className="text-[11px] text-text-muted">Maps, SERP Dorks e Deep Crawl</p>
        </div>

        <div className="glass-panel p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Leads Hot (Score 70+)</span>
            <div className="w-8 h-8 rounded-lg bg-danger/15 text-danger flex items-center justify-center">
              <Fire size={20} weight="fill" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-text">{loading ? '...' : hotLeadsCount}</span>
            <span className="text-xs text-text-muted">Alta prioridade</span>
          </div>
          <p className="text-[11px] text-text-muted">Contatos completos + oportunidade clara</p>
        </div>

        <Link to="/app/campaigns" className="glass-panel p-5 space-y-3 hover:border-warning/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Campanhas & WhatsApp</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-warning/15 text-warning border border-warning/25">
              <ClockCountdown size={11} /> Em breve
            </span>
          </div>
          <div className="flex items-center gap-2 text-text-muted pt-1">
            <Megaphone size={22} className="text-warning/80" />
            <WhatsappLogo size={22} className="text-success/80" />
          </div>
          <p className="text-[11px] text-text-muted">Disparos e instâncias Evolution na próxima fase</p>
        </Link>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Leads */}
        <div className="lg:col-span-2 glass-panel p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-border/40 pb-3">
            <div className="flex items-center gap-2">
              <Clock size={18} className="text-primary" />
              <h2 className="text-base font-bold text-text">Últimos Leads Capturados</h2>
            </div>
            <Link to="/app/leads" className="text-xs text-primary hover:underline flex items-center gap-1">
              Ver Todos <ArrowUpRight size={14} />
            </Link>
          </div>

          {loadingLeads ? (
            <div className="space-y-3 py-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-12 bg-surface-elevated/40 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : recentLeads.length === 0 ? (
            <div className="empty-state py-12">
              <MagnifyingGlass size={40} className="empty-state-icon text-text-muted/40" />
              <p className="empty-state-title">Nenhum lead capturado ainda</p>
              <p className="empty-state-description">Inicie uma busca segmentada no módulo Hunter ou faça o Raio-X de um site.</p>
              <Link to="/app/hunter" className="btn btn-primary btn-sm mt-2">Ir ao Hunter</Link>
            </div>
          ) : (
            <div className="divide-y divide-border/30">
              {recentLeads.map((lead) => (
                <Link
                  key={lead.id}
                  to={`/app/leads/${lead.id}`}
                  className="py-3 flex items-center justify-between hover:bg-surface-elevated/20 px-2 rounded-lg transition-colors gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-sm font-semibold text-text truncate">{lead.company || lead.name}</p>
                    <div className="flex items-center gap-2 text-xs text-text-muted flex-wrap">
                      <span>{lead.city ?? 'Brasil'}</span>
                      {(lead.whatsapp || lead.phone) && <span>• {lead.whatsapp || lead.phone}</span>}
                      {lead.niche && <span>• {lead.niche}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <PriorityBadge priority={lead.outreach_priority} />
                    <LeadStatusBadge status={lead.status} />
                    <span className="text-[11px] text-text-muted hidden sm:inline">{formatDate(lead.created_at)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Insights & Quick Links */}
        <div className="space-y-6">
          <div className="glass-panel p-6 space-y-4">
            <h2 className="text-base font-bold text-text border-b border-border/40 pb-3">Acesso Rápido</h2>
            <div className="space-y-2">
              <Link
                to="/app/hunter"
                className="flex items-center justify-between p-3 rounded-lg border border-border/40 hover:border-primary/40 hover:bg-primary/5 transition-all group"
              >
                <div>
                  <p className="text-xs font-semibold text-text">Busca Segmentada + Raio-X</p>
                  <p className="text-[11px] text-text-muted">Maps, Dorks, CNPJ e Sistemas</p>
                </div>
                <ArrowUpRight size={16} className="text-text-muted group-hover:text-primary" />
              </Link>

              <Link
                to="/app/segments"
                className="flex items-center justify-between p-3 rounded-lg border border-border/40 hover:border-primary/40 hover:bg-primary/5 transition-all group"
              >
                <div>
                  <p className="text-xs font-semibold text-text">Catálogo de Sistemas & Nichos</p>
                  <p className="text-[11px] text-text-muted">Filtrar lacunas digitais e exportar</p>
                </div>
                <ArrowUpRight size={16} className="text-text-muted group-hover:text-primary" />
              </Link>

              <Link
                to="/app/settings"
                className="flex items-center justify-between p-3 rounded-lg border border-border/40 hover:border-primary/40 hover:bg-primary/5 transition-all group"
              >
                <div>
                  <p className="text-xs font-semibold text-text">Conexão VPS & Tokens</p>
                  <p className="text-[11px] text-text-muted">URL da API e gerenciamento de chaves</p>
                </div>
                <ArrowUpRight size={16} className="text-text-muted group-hover:text-primary" />
              </Link>
            </div>
          </div>

          {(topTechnologies.length > 0 || topOpportunities.length > 0) && (
            <div className="glass-panel p-6 space-y-4">
              <h2 className="text-sm font-bold text-text border-b border-border/40 pb-2">
                Tecnologias & Oportunidades na Base
              </h2>
              {topTechnologies.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {topTechnologies.map(([tech, count]) => (
                    <span key={tech} className="tag-chip text-[11px]">
                      {tech} ({count})
                    </span>
                  ))}
                </div>
              )}
              {topOpportunities.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border/30">
                  {topOpportunities.map(([tag, count]) => (
                    <span key={tag} className="badge badge-warning text-[10px]">
                      {tag}: {count}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
