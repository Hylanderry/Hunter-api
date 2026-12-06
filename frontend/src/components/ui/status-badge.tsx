import {
  ArrowClockwise,
  CheckCircle,
  Clock,
  Fire,
  Snowflake,
  Thermometer,
  WarningCircle,
  XCircle,
} from '@phosphor-icons/react'

const LEAD_STATUS_MAP: Record<string, { label: string; cls: string }> = {
  new: { label: 'Novo', cls: 'bg-primary/15 text-primary border-primary/25' },
  enriched: { label: 'Enriquecido', cls: 'bg-success/15 text-success border-success/25' },
  contacted: { label: 'Contatado', cls: 'bg-warning/15 text-warning border-warning/25' },
  drafted: { label: 'Rascunho', cls: 'bg-surface-elevated text-text-muted border-border' },
  sent: { label: 'Enviado', cls: 'bg-primary/15 text-primary border-primary/25' },
  replied: { label: 'Respondeu', cls: 'bg-success/15 text-success border-success/25' },
  responded: { label: 'Respondeu', cls: 'bg-success/15 text-success border-success/25' },
  converted: { label: 'Convertido', cls: 'bg-success/20 text-success border-success/35' },
  unsubscribed: { label: 'Opt-out', cls: 'bg-surface-elevated text-text-muted border-border' },
}

export function LeadStatusBadge({ status }: { status?: string | null }) {
  const key = (status || 'new').toLowerCase()
  const cfg = LEAD_STATUS_MAP[key] || {
    label: status || 'new',
    cls: 'bg-surface-elevated text-text-muted border-border',
  }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${cfg.cls}`}>
      {cfg.label}
    </span>
  )
}

export function PriorityBadge({ priority }: { priority?: string | null }) {
  if (!priority) return null
  const key = priority.toLowerCase()
  if (key === 'hot') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-danger/15 text-danger border border-danger/25">
        <Fire size={12} weight="fill" /> Hot
      </span>
    )
  }
  if (key === 'warm') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-warning/15 text-warning border border-warning/25">
        <Thermometer size={12} weight="fill" /> Warm
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-surface-elevated text-text-muted border border-border">
      <Snowflake size={12} /> Cold
    </span>
  )
}

export function JobStatusBadge({ status }: { status: string }) {
  switch (status) {
    case 'running':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/15 text-primary border border-primary/20">
          <ArrowClockwise size={12} className="animate-spin" /> Executando
        </span>
      )
    case 'queued':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-warning/15 text-warning border border-warning/20">
          <Clock size={12} /> Na Fila
        </span>
      )
    case 'completed':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success/15 text-success border border-success/20">
          <CheckCircle size={12} /> Concluída
        </span>
      )
    case 'failed':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-danger/15 text-danger border border-danger/20">
          <WarningCircle size={12} /> Falhou
        </span>
      )
    case 'cancelled':
    case 'cancelling':
    case 'interrupted':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface-elevated text-text-muted border border-border">
          <XCircle size={12} /> {status === 'cancelling' ? 'Cancelando' : status === 'interrupted' ? 'Interrompida' : 'Cancelada'}
        </span>
      )
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface-elevated text-text-muted border border-border">
          {status}
        </span>
      )
  }
}
