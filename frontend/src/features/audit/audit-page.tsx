import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BookOpen,
  MagnifyingGlass,
  Info,
  ArrowClockwise,
  CheckCircle,
  WarningCircle,
} from '@phosphor-icons/react'
import { hunterApi, queryKeys, type ActivityLogItem } from '@/lib/api'
import { PageHeader } from '@/components/ui/page-header'
import { Modal } from '@/components/ui/modal'
import { cn, formatDateTime } from '@/lib/utils'

export default function AuditPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedLog, setSelectedLog] = useState<ActivityLogItem | null>(null)

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: queryKeys.activity(100),
    queryFn: () => hunterApi.getActivityLogs(100),
  })

  const logs = [...(data?.entries ?? [])].reverse()
  const filteredLogs = logs.filter(
    l =>
      l.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.agent.toLowerCase().includes(searchQuery.toLowerCase()) ||
      JSON.stringify(l.details ?? {}).toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Atividade & Logs"
        subtitle={`${filteredLogs.length} registros recentes`}
        title="Auditoria da Hunter API"
        description="Acompanhe em tempo real todas as execuções de scraper, criações de leads, tokens e erros registrados pela API."
        actions={
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="btn btn-secondary btn-md gap-2"
          >
            <ArrowClockwise size={16} className={cn(isFetching && 'animate-spin')} />
            <span>Atualizar Logs</span>
          </button>
        }
      />

      <div className="glass-panel p-4">
        <div className="relative">
          <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Filtrar por agente, ação ou detalhe..."
            className="input pl-9 text-xs"
          />
        </div>
      </div>

      <div className="glass-panel overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map(n => <div key={n} className="h-12 bg-surface-elevated/40 rounded-lg animate-pulse" />)}
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="empty-state py-16">
            <BookOpen size={40} className="empty-state-icon text-text-muted/40" />
            <p className="empty-state-title">Nenhum evento registrado</p>
            <p className="empty-state-description">As operações na API aparecerão nesta trilha.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-border/40 bg-surface-elevated/30 text-text-muted uppercase text-[10px]">
                  <th className="p-3 pl-4">Data / Hora</th>
                  <th className="p-3">Módulo / Agente</th>
                  <th className="p-3">Ação</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 pr-4 text-right">Detalhes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {filteredLogs.map((log, idx) => (
                  <tr key={`${log.timestamp}-${idx}`} className="hover:bg-surface-elevated/20">
                    <td className="p-3 pl-4 text-text-muted font-mono">{formatDateTime(log.timestamp)}</td>
                    <td className="p-3"><span className="badge badge-primary">{log.agent}</span></td>
                    <td className="p-3 font-semibold text-text">{log.action}</td>
                    <td className="p-3">
                      {log.success !== false ? (
                        <span className="inline-flex items-center gap-1 text-success">
                          <CheckCircle size={14} /> OK
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-danger">
                          <WarningCircle size={14} /> Erro
                        </span>
                      )}
                    </td>
                    <td className="p-3 pr-4 text-right">
                      <button
                        onClick={() => setSelectedLog(log)}
                        className="btn btn-ghost btn-sm text-text-muted hover:text-text p-1"
                        title="Inspecionar JSON"
                      >
                        <Info size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={`Evento: ${selectedLog?.action ?? ''}`}
        maxWidth="lg"
      >
        {selectedLog && (
          <div className="space-y-3 text-xs">
            <p className="text-text-muted">
              Agente: <strong className="text-text">{selectedLog.agent}</strong> • {formatDateTime(selectedLog.timestamp)}
            </p>
            <pre className="p-3 rounded-lg bg-surface border border-border/50 font-mono text-[11px] overflow-x-auto max-h-80 text-primary">
              {JSON.stringify(selectedLog.details ?? {}, null, 2)}
            </pre>
          </div>
        )}
      </Modal>
    </div>
  )
}
