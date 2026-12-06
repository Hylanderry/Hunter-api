import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Funnel, Cpu, Tag, DownloadSimple, MagnifyingGlass, ClockCountdown } from '@phosphor-icons/react'
import { hunterApi, queryKeys, type LeadsFilterParams } from '@/lib/api'
import { PageHeader } from '@/components/ui/page-header'
import { toast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'

export default function SegmentsPage() {
  const [activeTab, setActiveTab] = useState<'explorer' | 'catalog'>('explorer')
  const [niche, setNiche] = useState('')
  const [opportunity, setOpportunity] = useState('')
  const [tech, setTech] = useState('')
  const [missingTech, setMissingTech] = useState('')
  const [hasWhatsapp, setHasWhatsapp] = useState(true)

  const { data: presets, isLoading: loadingPresets } = useQuery({
    queryKey: queryKeys.presets,
    queryFn: hunterApi.getPresets,
    staleTime: 5 * 60_000,
  })

  const filters: LeadsFilterParams = {
    niche: niche || undefined,
    opportunity: opportunity || undefined,
    tech: tech.trim() || undefined,
    missing_tech: missingTech.trim() || undefined,
    has_whatsapp: hasWhatsapp ? 'true' : undefined,
  }

  const { data: previewData, isLoading: loadingLeads } = useQuery({
    queryKey: queryKeys.leads(filters),
    queryFn: () => hunterApi.getLeads(filters),
  })

  async function handleExportSegment(format: 'xlsx' | 'csv') {
    try {
      await hunterApi.downloadExport(format, 'segmented', filters)
      toast.success(`Segmento exportado em ${format.toUpperCase()}`)
    } catch (err) {
      toast.error('Erro ao exportar segmento', (err as Error).message)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Audiência & Catálogo"
        subtitle={`${presets?.technologies.total_signatures ?? 0} assinaturas de sistemas`}
        title="Segmentos, Nichos & Sistemas"
        description="Explore nichos, tecnologias e lacunas digitais da base e exporte públicos segmentados prontos para prospecção."
        actions={
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-warning/15 text-warning border border-warning/25">
            <ClockCountdown size={14} /> Segmentos Agendados: Em breve
          </span>
        }
      />

      <div className="flex items-center gap-2 border-b border-border/40 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('explorer')}
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors',
            activeTab === 'explorer'
              ? 'bg-primary/15 text-primary border border-primary/20'
              : 'text-text-muted hover:text-text hover:bg-surface-elevated/40'
          )}
        >
          <Funnel size={16} /> Explorador de Segmentos
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors',
            activeTab === 'catalog'
              ? 'bg-primary/15 text-primary border border-primary/20'
              : 'text-text-muted hover:text-text hover:bg-surface-elevated/40'
          )}
        >
          <Cpu size={16} /> Catálogo de Sistemas ({presets?.technologies.total_signatures ?? 0})
        </button>
      </div>

      {activeTab === 'explorer' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="glass-panel p-6 space-y-4">
            <h2 className="text-sm font-bold text-text border-b border-border/40 pb-2">Montar Público Alvo</h2>
            <div className="field">
              <label className="label">Nicho</label>
              <select value={niche} onChange={(e) => setNiche(e.target.value)} className="input text-xs">
                <option value="">Todos os nichos</option>
                {(presets?.niches ?? []).map((n) => (
                  <option key={n.id} value={n.id}>{n.name}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="label">Oportunidade (Tag)</label>
              <select value={opportunity} onChange={(e) => setOpportunity(e.target.value)} className="input text-xs">
                <option value="">Qualquer oportunidade</option>
                {(presets?.opportunity_tags ?? []).map((tag) => (
                  <option key={tag} value={tag}>{tag}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="label">Sistema / Tech Instalado</label>
              <input
                type="text"
                value={tech}
                onChange={(e) => setTech(e.target.value)}
                placeholder="Ex: WordPress, Shopify, Feegow"
                className="input text-xs"
              />
            </div>

            <div className="field">
              <label className="label">Sem Tecnologia</label>
              <input
                type="text"
                value={missingTech}
                onChange={(e) => setMissingTech(e.target.value)}
                placeholder="Ex: Meta Pixel, RD Station"
                className="input text-xs"
              />
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input type="checkbox" checked={hasWhatsapp} onChange={(e) => setHasWhatsapp(e.target.checked)} />
              <span>Somente com WhatsApp</span>
            </label>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                disabled={(previewData?.count ?? 0) === 0}
                onClick={() => handleExportSegment('xlsx')}
                className="btn btn-primary btn-sm flex-1 gap-1"
              >
                <DownloadSimple size={14} /> Excel
              </button>
              <button
                type="button"
                disabled={(previewData?.count ?? 0) === 0}
                onClick={() => handleExportSegment('csv')}
                className="btn btn-secondary btn-sm flex-1 gap-1"
              >
                <DownloadSimple size={14} /> CSV
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 glass-panel p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-border/40 pb-3">
              <h2 className="text-sm font-bold text-text flex items-center gap-2">
                <MagnifyingGlass size={16} className="text-primary" />
                Prévia do Segmento ({loadingLeads ? '...' : previewData?.count ?? 0} leads)
              </h2>
            </div>

            {loadingLeads ? (
              <div className="space-y-2">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-12 skeleton" />
                ))}
              </div>
            ) : (previewData?.leads ?? []).length === 0 ? (
              <div className="empty-state py-12">
                <Tag size={40} className="empty-state-icon text-text-muted/40" />
                <p className="empty-state-title">Nenhum lead combina com esses filtros</p>
                <p className="empty-state-description">Ajuste os critérios ao lado ou rode uma nova busca no Hunter.</p>
              </div>
            ) : (
              <div className="divide-y divide-border/30 max-h-[420px] overflow-y-auto text-xs">
                {(previewData?.leads ?? []).slice(0, 40).map((lead) => (
                  <div key={lead.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-text">{lead.company || lead.name}</p>
                      <p className="text-text-muted">
                        {lead.city || '—'} · {lead.whatsapp || lead.phone || lead.email || 'Sem contato'}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1 justify-end max-w-[220px]">
                      {(lead.systems_detected ?? lead.tech_stack ?? []).slice(0, 3).map((t) => (
                        <span key={t} className="tag-chip text-[10px]">{t}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : loadingPresets ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-32 skeleton" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.entries(presets?.technologies.categories ?? {}).map(([cat, items]) => (
            <div key={cat} className="glass-panel p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-text uppercase tracking-wider">{cat.replace(/_/g, ' ')}</h3>
                <span className="badge badge-primary">{items.length}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {items.map((item) => (
                  <span key={item} className="tag-chip text-[11px]">{item}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
