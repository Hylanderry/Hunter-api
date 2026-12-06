import { useParams, Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  WhatsappLogo,
  Globe,
  MapPin,
  Star,
  ArrowLeft,
  Phone,
  EnvelopeSimple,
  WarningCircle,
  Crosshair,
  IdentificationCard,
  Cpu,
  CheckCircle,
  Trash,
} from '@phosphor-icons/react'
import { hunterApi, queryKeys } from '@/lib/api'
import { LeadStatusBadge, PriorityBadge } from '@/components/ui/status-badge'
import { buildWhatsappUrl, formatDateTime } from '@/lib/utils'
import { toast } from '@/hooks/use-toast'

export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: lead, isLoading, isError } = useQuery({
    queryKey: queryKeys.lead(id || ''),
    queryFn: () => hunterApi.getLeadById(id!),
    enabled: Boolean(id),
  })

  const updateStatusMutation = useMutation({
    mutationFn: (status: string) => hunterApi.updateLead(id!, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.lead(id!) })
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      toast.success('Status atualizado')
    },
  })

  const reinspectMutation = useMutation({
    mutationFn: async () => {
      if (!lead?.website) throw new Error('Lead não possui website cadastrado.')
      const res = await hunterApi.inspectWebsite({
        url: lead.website,
        maxPages: 4,
        checkSubdomains: true,
        lookupCnpj: true,
        niche: lead.niche || null,
        saveLead: false,
      })
      await hunterApi.updateLead(lead.id, {
        tech_stack: res.tech_stack,
        systems_detected: res.systems_detected,
        subdomains: res.subdomains,
        whatsapp: res.whatsapp || lead.whatsapp,
        whatsapp_url: res.whatsapp_url || lead.whatsapp_url,
        email: res.email_found || lead.email,
        cnpj: res.cnpj || lead.cnpj,
        has_ssl: res.has_ssl,
        digital_maturity_score: res.digital_maturity_score,
        lead_score: res.lead_score,
        outreach_priority: res.outreach_priority,
        opportunity_tags: res.opportunity_tags,
        opportunities: res.opportunities,
        pain_hypothesis: res.pain_hypothesis,
        niche: res.niche || lead.niche,
      })
      return res
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.lead(id!) })
      toast.success('Raio-X atualizado com sucesso!')
    },
    onError: (err: Error) => toast.error('Erro ao re-inspecionar', err.message),
  })

  const validateEmailMutation = useMutation({
    mutationFn: (email: string) => hunterApi.validateEmail(email),
    onSuccess: (res) => {
      const valid = Boolean(res.valid)
      toast[valid ? 'success' : 'warning'](
        valid ? 'E-mail válido!' : 'E-mail com risco',
        `Score: ${String(res.score ?? '—')} · MX: ${res.mx_found ? 'OK' : 'Ausente'}`
      )
    },
    onError: (err: Error) => toast.error('Erro na validação', err.message),
  })

  const deleteMutation = useMutation({
    mutationFn: () => hunterApi.deleteLead(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      toast.success('Lead removido')
      navigate('/app/leads')
    },
  })

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-36 bg-surface-elevated/40 rounded-lg animate-pulse" />
        <div className="h-44 glass-panel animate-pulse" />
      </div>
    )
  }

  if (isError || !lead) {
    return (
      <div className="glass-panel p-12 text-center space-y-4 max-w-md mx-auto my-12">
        <WarningCircle size={48} className="mx-auto text-danger/60" />
        <h2 className="text-lg font-bold text-text">Lead Não Encontrado</h2>
        <p className="text-xs text-text-muted">O registro solicitado não existe na API.</p>
        <Link to="/app/leads" className="btn btn-primary btn-sm inline-flex items-center gap-2">
          <ArrowLeft size={16} /> Voltar aos Leads
        </Link>
      </div>
    )
  }

  const latestEnr = lead.enrichments?.[lead.enrichments.length - 1]
  const whatsappUrl = lead.whatsapp_url || buildWhatsappUrl(lead.whatsapp || lead.phone)
  const techStack = lead.tech_stack?.length ? lead.tech_stack : (latestEnr?.tech_stack ?? [])
  const systems = lead.systems_detected?.length ? lead.systems_detected : (latestEnr?.systems_detected ?? [])
  const subdomains = lead.subdomains?.length ? lead.subdomains : (latestEnr?.subdomains ?? [])
  const opportunities = lead.opportunities?.length ? lead.opportunities : (latestEnr?.opportunities ?? [])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/app/leads" className="btn btn-ghost btn-sm gap-2">
          <ArrowLeft size={16} /> Voltar à Lista
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {lead.website && (
            <button
              type="button"
              disabled={reinspectMutation.isPending}
              onClick={() => reinspectMutation.mutate()}
              className="btn btn-secondary btn-sm gap-1.5"
            >
              <Crosshair size={15} />
              <span>{reinspectMutation.isPending ? 'Inspecionando...' : 'Re-inspecionar Site'}</span>
            </button>
          )}
          {lead.email && (
            <button
              type="button"
              disabled={validateEmailMutation.isPending}
              onClick={() => validateEmailMutation.mutate(lead.email!)}
              className="btn btn-secondary btn-sm gap-1.5"
            >
              <CheckCircle size={15} /> Validar E-mail
            </button>
          )}
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm bg-success hover:bg-success/90 gap-1.5"
            >
              <WhatsappLogo size={16} weight="fill" /> Abrir WhatsApp
            </a>
          )}
          <button
            type="button"
            onClick={() => deleteMutation.mutate()}
            className="btn btn-danger-ghost btn-sm"
            title="Excluir lead"
          >
            <Trash size={15} />
          </button>
        </div>
      </div>

      {/* Hero Card */}
      <div className="glass-panel p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold text-text">{lead.company || lead.name}</h1>
              <PriorityBadge priority={lead.outreach_priority} />
              <LeadStatusBadge status={lead.status} />
              {lead.rating && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-warning bg-warning/10 px-2.5 py-0.5 rounded-full border border-warning/20">
                  <Star size={13} weight="fill" /> {lead.rating} ({lead.reviews ?? 0})
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-text-muted">
              {lead.city && (
                <span className="flex items-center gap-1">
                  <MapPin size={14} className="text-primary" /> {lead.city}{lead.uf ? `, ${lead.uf}` : ''}
                </span>
              )}
              {(lead.whatsapp || lead.phone) && (
                <span className="flex items-center gap-1 font-mono text-text">
                  <Phone size={14} className="text-success" /> {lead.whatsapp || lead.phone}
                </span>
              )}
              {lead.email && (
                <span className="flex items-center gap-1 text-text">
                  <EnvelopeSimple size={14} className="text-primary" /> {lead.email}
                </span>
              )}
              {lead.website && (
                <a href={lead.website} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-primary hover:underline">
                  <Globe size={14} /> {lead.website}
                </a>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right text-xs">
              <p className="text-text-muted">Lead Score</p>
              <p className="text-xl font-bold text-primary">{lead.lead_score ?? '—'}/100</p>
            </div>
            <select
              value={lead.status}
              onChange={(e) => updateStatusMutation.mutate(e.target.value)}
              className="input text-xs w-36"
            >
              <option value="new">Novo</option>
              <option value="enriched">Enriquecido</option>
              <option value="contacted">Contatado</option>
              <option value="responded">Respondeu</option>
              <option value="converted">Convertido</option>
              <option value="unsubscribed">Opt-out</option>
            </select>
          </div>
        </div>

        {lead.pain_hypothesis && (
          <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/25 text-xs text-text">
            <strong className="text-primary">Argumento / Pitch Sugerido: </strong>
            {lead.pain_hypothesis}
          </div>
        )}
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel p-6 space-y-4 text-xs">
          <h2 className="text-base font-bold text-text flex items-center gap-2 border-b border-border/40 pb-2">
            <Cpu size={18} className="text-primary" /> Stack, Sistemas & Oportunidades
          </h2>

          <div className="space-y-2">
            <p className="text-text-muted font-semibold">Tecnologias Detectadas ({techStack.length})</p>
            {techStack.length === 0 ? (
              <p className="text-text-muted">Nenhuma tecnologia detectada ainda.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {techStack.map((t) => (
                  <span key={t} className="badge badge-default">{t}</span>
                ))}
              </div>
            )}
          </div>

          {systems.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-border/30">
              <p className="text-text-muted font-semibold">Sistemas de Negócio (CRM / Agendamento / Chat)</p>
              <div className="flex flex-wrap gap-1.5">
                {systems.map((s) => (
                  <span key={s} className="badge badge-primary">{s}</span>
                ))}
              </div>
            </div>
          )}

          {subdomains.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-border/30">
              <p className="text-text-muted font-semibold">Subdomínios Descobertos</p>
              <div className="flex flex-wrap gap-1.5">
                {subdomains.map((sub) => (
                  <span key={sub} className="badge badge-default font-mono">{sub}</span>
                ))}
              </div>
            </div>
          )}

          {opportunities.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-border/30">
              <p className="text-text-muted font-semibold">Lacunas Digitais Identificadas</p>
              <ul className="space-y-1 text-text">
                {opportunities.map((opp) => (
                  <li key={opp} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-warning mt-1.5 shrink-0" />
                    <span>{opp}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="glass-panel p-6 space-y-4 text-xs">
          <h2 className="text-base font-bold text-text flex items-center gap-2 border-b border-border/40 pb-2">
            <IdentificationCard size={18} className="text-primary" /> Dados Societários (CNPJ) & Metadados
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-text-muted">CNPJ:</span>
              <p className="font-mono font-semibold text-text">{lead.cnpj || '—'}</p>
            </div>
            <div>
              <span className="text-text-muted">Porte:</span>
              <p className="font-semibold text-text">{lead.company_size || '—'}</p>
            </div>
            <div className="col-span-2">
              <span className="text-text-muted">Razão Social:</span>
              <p className="font-semibold text-text">{lead.company_legal_name || '—'}</p>
            </div>
            <div>
              <span className="text-text-muted">Maturidade Digital:</span>
              <p className="font-semibold text-text">{lead.digital_maturity_score ?? '—'}/100</p>
            </div>
            <div>
              <span className="text-text-muted">Cadastrado em:</span>
              <p className="font-semibold text-text">{formatDateTime(lead.created_at)}</p>
            </div>
          </div>

          {lead.decision_makers && lead.decision_makers.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-border/30">
              <p className="text-text-muted font-semibold">Sócios / Decisores (QSA)</p>
              <div className="space-y-1.5">
                {lead.decision_makers.map((s) => (
                  <div key={s.nome} className="p-2 rounded-lg bg-surface border border-border/40 flex justify-between">
                    <span className="font-semibold text-text">{s.nome}</span>
                    <span className="text-text-muted">{s.qualificacao}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
