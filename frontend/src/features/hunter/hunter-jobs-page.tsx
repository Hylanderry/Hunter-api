import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowClockwise,
  Sparkle,
  XCircle,
  Info,
  ListDashes,
} from '@phosphor-icons/react'
import { hunterApi, queryKeys, type ScrapeJobSummary } from '@/lib/api'
import { PageHeader } from '@/components/ui/page-header'
import { JobStatusBadge } from '@/components/ui/status-badge'
import { Modal } from '@/components/ui/modal'
import { toast } from '@/hooks/use-toast'
import { cn, formatDateTime } from '@/lib/utils'

export default function HunterJobsPage() {
  const queryClient = useQueryClient()
  const [filterStatus, setFilterStatus] = useState<'all' | 'running' | 'completed' | 'failed'>('all')
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null)

  // Conditional polling: ONLY polls while a job is queued/running (prevents infinite background loops!)
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: queryKeys.jobs,
    queryFn: () => hunterApi.getScrapeJobs(50),
    refetchInterval: (query) => {
      const jobs = query.state.data?.jobs ?? []
      const hasActive = jobs.some((j) => j.status === 'queued' || j.status === 'running')
      return hasActive ? 3000 : false
    },
  })

  const { data: selectedJob } = useQuery({
    queryKey: queryKeys.job(selectedJobId || ''),
    queryFn: () => hunterApi.getScrapeJob(selectedJobId!),
    enabled: Boolean(selectedJobId),
  })

  const cancelMutation = useMutation({
    mutationFn: hunterApi.cancelScrapeJob,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.jobs })
      toast.warning('Job cancelado.')
    },
    onError: (err: Error) => toast.error('Erro ao cancelar job', err.message),
  })

  const allJobs: ScrapeJobSummary[] = data?.jobs ?? []
  const filteredJobs = allJobs.filter((job) => {
    if (filterStatus === 'all') return true
    if (filterStatus === 'running') return job.status === 'queued' || job.status === 'running'
    if (filterStatus === 'completed') return job.status === 'completed'
    return job.status === 'failed' || job.status === 'cancelled'
  })

  const runningCount = allJobs.filter((j) => j.status === 'queued' || j.status === 'running').length
  const completedCount = allJobs.filter((j) => j.status === 'completed').length
  const failedCount = allJobs.filter((j) => j.status === 'failed').length

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Scraping & Filas"
        subtitle={runningCount > 0 ? 'Atualização automática ativa' : 'Fila ociosa'}
        title="Central de Tarefas Hunter"
        description="Acompanhe os jobs concorrentes de prospecção, taxa de filtro por segmento e leads gravados."
        actions={
          <>
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="btn btn-secondary btn-md gap-2"
            >
              <ArrowClockwise size={16} className={cn(isFetching && 'animate-spin')} />
              <span>Atualizar</span>
            </button>
            <Link to="/app/hunter" className="btn btn-primary btn-md gap-2 shadow-lg shadow-primary/20">
              <Sparkle size={18} weight="fill" />
              <span>Nova Busca</span>
            </Link>
          </>
        }
      />

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-4 space-y-1">
          <span className="text-xs text-text-muted font-medium">Total Registrado</span>
          <p className="text-2xl font-bold text-text">{isLoading ? '...' : allJobs.length}</p>
        </div>
        <div className="glass-panel p-4 space-y-1 border-l-2 border-l-primary">
          <span className="text-xs text-text-muted font-medium">Em Execução / Fila</span>
          <p className="text-2xl font-bold text-primary">{isLoading ? '...' : runningCount}</p>
        </div>
        <div className="glass-panel p-4 space-y-1 border-l-2 border-l-success">
          <span className="text-xs text-text-muted font-medium">Concluídas</span>
          <p className="text-2xl font-bold text-success">{isLoading ? '...' : completedCount}</p>
        </div>
        <div className="glass-panel p-4 space-y-1 border-l-2 border-l-danger">
          <span className="text-xs text-text-muted font-medium">Falhas</span>
          <p className="text-2xl font-bold text-danger">{isLoading ? '...' : failedCount}</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-border/40 pb-2 overflow-x-auto">
        {(
          [
            { id: 'all', label: 'Todas' },
            { id: 'running', label: 'Em Execução' },
            { id: 'completed', label: 'Concluídas' },
            { id: 'failed', label: 'Falhas / Canceladas' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterStatus(tab.id)}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors shrink-0',
              filterStatus === tab.id
                ? 'bg-primary/15 text-primary border border-primary/20 font-semibold'
                : 'text-text-muted hover:text-text hover:bg-surface-elevated/40'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Jobs Table */}
      {isLoading ? (
        <div className="glass-panel p-6 space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-14 bg-surface-elevated/40 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="glass-panel p-12 text-center space-y-3">
          <ListDashes size={48} className="mx-auto text-text-muted/40" />
          <h3 className="text-base font-semibold text-text">Nenhuma tarefa encontrada</h3>
          <p className="text-xs text-text-muted max-w-sm mx-auto">
            Inicie uma busca segmentada no módulo Hunter para acompanhar a fila aqui.
          </p>
          <Link to="/app/hunter" className="btn btn-primary btn-sm inline-flex items-center gap-2 mt-2">
            <Sparkle size={16} /> Nova Busca Hunter
          </Link>
        </div>
      ) : (
        <div className="glass-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border/40 text-text-muted font-semibold bg-surface-elevated/20">
                  <th className="py-3 px-4">Alvo / Modo</th>
                  <th className="py-3 px-4">Local</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Progresso</th>
                  <th className="py-3 px-4">Funil (Match / Criados)</th>
                  <th className="py-3 px-4">Criado em</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {filteredJobs.map((job) => (
                  <tr key={job.id} className="hover:bg-surface-elevated/20 transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-text">{job.query}</p>
                      <span className="text-[10px] font-mono text-text-muted">{job.mode}</span>
                    </td>
                    <td className="py-3 px-4 text-text-muted">{job.location || 'Geral'}</td>
                    <td className="py-3 px-4">
                      <JobStatusBadge status={job.status} />
                    </td>
                    <td className="py-3 px-4 min-w-[140px]">
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] text-text-muted">
                          <span>
                            {job.stats.analyzed}/{job.stats.discovered}
                          </span>
                          <span>{job.progress_pct}%</span>
                        </div>
                        <div className="progress-bar">
                          <div className="progress-fill" style={{ width: `${job.progress_pct}%` }} />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-text-muted">
                      <span className="text-success font-semibold">{job.stats.created}</span> criados ·{' '}
                      <span>{job.stats.filtered_out_by_segment}</span> filtrados ·{' '}
                      <span>{job.stats.duplicates_filtered}</span> dup
                    </td>
                    <td className="py-3 px-4 text-text-muted">{formatDateTime(job.created_at)}</td>
                    <td className="py-3 px-4 text-right space-x-1">
                      {(job.status === 'queued' || job.status === 'running') && (
                        <button
                          type="button"
                          onClick={() => cancelMutation.mutate(job.id)}
                          className="btn btn-ghost btn-sm text-danger p-1"
                          title="Cancelar tarefa"
                        >
                          <XCircle size={16} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedJobId(job.id)}
                        className="btn btn-ghost btn-sm text-text-muted hover:text-text p-1"
                        title="Ver detalhes"
                      >
                        <Info size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Job Detail Modal */}
      <Modal
        open={Boolean(selectedJobId && selectedJob)}
        onClose={() => setSelectedJobId(null)}
        title="Detalhes da Tarefa Hunter"
        maxWidth="lg"
      >
        {selectedJob && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-text-muted">ID:</span>
                <p className="font-mono text-text font-semibold">{selectedJob.id}</p>
              </div>
              <div>
                <span className="text-text-muted">Status:</span>
                <div className="mt-0.5">
                  <JobStatusBadge status={selectedJob.status} />
                </div>
              </div>
              <div>
                <span className="text-text-muted">Descobertos / Analisados:</span>
                <p className="font-semibold text-text">
                  {selectedJob.stats.discovered} / {selectedJob.stats.analyzed}
                </p>
              </div>
              <div>
                <span className="text-text-muted">Match Segmento / Criados:</span>
                <p className="font-semibold text-success">
                  {selectedJob.stats.matched_segment} / {selectedJob.stats.created}
                </p>
              </div>
            </div>

            {selectedJob.dorks_executed && selectedJob.dorks_executed.length > 0 && (
              <div className="space-y-1">
                <span className="font-semibold text-text-muted">Dorks Executadas:</span>
                <div className="p-2.5 rounded-lg bg-bg border border-border/40 space-y-1">
                  {selectedJob.dorks_executed.map((d) => (
                    <p key={d} className="font-mono text-[11px] text-primary break-all">
                      {d}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {selectedJob.error && (
              <div className="p-3 rounded-lg bg-danger/10 border border-danger/25 text-danger font-mono text-[11px]">
                {selectedJob.error}
              </div>
            )}

            <div className="space-y-1">
              <span className="font-semibold text-text-muted">
                Leads Capturados ({selectedJob.leads?.length ?? 0}):
              </span>
              {selectedJob.leads?.length > 0 ? (
                <div className="max-h-48 overflow-y-auto divide-y divide-border/30 border border-border/40 rounded-lg">
                  {selectedJob.leads.map((l) => (
                    <Link
                      key={l.id}
                      to={`/app/leads/${l.id}`}
                      onClick={() => setSelectedJobId(null)}
                      className="flex items-center justify-between p-2.5 hover:bg-surface-elevated/30"
                    >
                      <span className="font-semibold text-text">{l.company || l.name}</span>
                      <span className="text-primary font-mono">{l.whatsapp || l.email || l.website || 'Ver'}</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-text-muted">Nenhum lead gravado nesta execução.</p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
