import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarBlank,
  ChatCircle,
  ClockCountdown,
  Lightning,
  Megaphone,
  SquaresFour,
  WhatsappLogo,
} from '@phosphor-icons/react'

export type UpcomingFeatureKey =
  | 'campaigns'
  | 'calendar'
  | 'inbox'
  | 'whatsapp'
  | 'integrations'
  | 'workspaces'

interface FeatureMeta {
  title: string
  subtitle: string
  description: string
  icon: React.ElementType
  plannedItems: string[]
}

const FEATURES: Record<UpcomingFeatureKey, FeatureMeta> = {
  campaigns: {
    title: 'Campanhas de Prospecção',
    subtitle: 'Em breve no Backend VPS',
    description:
      'Motor de cadências automáticas multi-etapa usando os leads qualificados e oportunidades detectadas pelo Hunter.',
    icon: Megaphone,
    plannedItems: [
      'Sequências com intervalo aleatório e janela de envio comercial',
      'Personalização dinâmica com pain_hypothesis e tecnologias detectadas',
      'Parada automática ao receber resposta (stop-on-reply)',
    ],
  },
  calendar: {
    title: 'Calendário & Cron Jobs',
    subtitle: 'Em breve no Backend VPS',
    description:
      'Agendamento recorrente de buscas segmentadas por cidade/nicho e programação visual de disparos.',
    icon: CalendarBlank,
    plannedItems: [
      'Execução automática semanal de buscas no Hunter',
      'Monitoramento contínuo de novos sites e sistemas no nicho',
      'Visão mensal de campanhas e tarefas agendadas',
    ],
  },
  inbox: {
    title: 'Inbox Unificado',
    subtitle: 'Em breve no Backend VPS',
    description:
      'Caixa de entrada centralizada para acompanhar respostas de prospecção e atualizar o funil dos leads em tempo real.',
    icon: ChatCircle,
    plannedItems: [
      'Histórico completo de conversas por lead',
      'Atribuição rápida de status (Respondeu / Convertido)',
      'Sugestões de resposta baseadas no diagnóstico do site',
    ],
  },
  whatsapp: {
    title: 'Frota WhatsApp',
    subtitle: 'Em breve no Backend VPS',
    description:
      'Conexão e balanceamento de múltiplas instâncias WhatsApp (Evolution API / Baileys) para prospecção ativa.',
    icon: WhatsappLogo,
    plannedItems: [
      'Pareamento via QR Code direto no painel',
      'Limite diário por chip e proteção anti-bloqueio',
      'Disparo direto dos leads validados com WhatsApp ativo',
    ],
  },
  integrations: {
    title: 'Webhooks & Integrações',
    subtitle: 'Em breve no Backend VPS',
    description:
      'Envio automático de leads quentes para n8n, Make, RD Station, HubSpot, Pipedrive e OpenRouter AI.',
    icon: Lightning,
    plannedItems: [
      'Webhooks em tempo real ao detectar leads com Score >= 70',
      'Sincronização nativa com CRMs (RD Station, HubSpot, Pipedrive)',
      'Enriquecimento opcional com LLMs via OpenRouter',
    ],
  },
  workspaces: {
    title: 'Workspaces & Multi-Tenancy',
    subtitle: 'Em breve no Backend VPS',
    description:
      'Separação completa de clientes/agências, créditos mensais por plano e controle de equipe para comercialização SaaS.',
    icon: SquaresFour,
    plannedItems: [
      'Múltiplos ambientes isolados por agência ou cliente',
      'Controle de cotas de scraping e exportações por plano',
      'Chaves de API e relatórios isolados por organização',
    ],
  },
}

export function ComingSoonPage({ feature }: { feature: UpcomingFeatureKey }) {
  const meta = FEATURES[feature]
  const Icon = meta.icon

  return (
    <div className="max-w-2xl mx-auto py-8 space-y-6">
      <div className="glass-panel p-8 text-center space-y-5 border border-border">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-warning/15 border border-warning/30 flex items-center justify-center text-warning">
          <Icon size={28} weight="duotone" />
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-warning/15 text-warning border border-warning/25">
            <ClockCountdown size={14} weight="bold" />
            Em breve
          </span>
          <h1 className="text-2xl font-bold text-text">{meta.title}</h1>
          <p className="text-xs text-text-muted max-w-lg mx-auto">{meta.description}</p>
        </div>

        <div className="text-left bg-surface/70 border border-border/50 rounded-xl p-4 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
            O que será acoplado quando o módulo estiver ativo na API
          </p>
          <ul className="space-y-1.5 text-xs text-text">
            {meta.plannedItems.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link to="/app/hunter" className="btn btn-primary btn-md gap-2">
            <span>Usar Hunter (Ativo)</span>
            <ArrowRight size={16} />
          </Link>
          <Link to="/app/leads" className="btn btn-secondary btn-md">
            Ver Leads Capturados
          </Link>
        </div>
      </div>
    </div>
  )
}
