import { useState, useDeferredValue } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Users,
  MagnifyingGlass,
  DownloadSimple,
  Star,
  Globe,
  Phone,
  MapPin,
  Trash,
  WhatsappLogo,
  ArrowUpRight,
  Funnel,
  X,
} from '@phosphor-icons/react'
import { hunterApi, queryKeys, type Lead, type LeadsFilterParams } from '@/lib/api'
import { PageHeader } from '@/components/ui/page-header'
import { Modal } from '@/components/ui/modal'
import { LeadStatusBadge, PriorityBadge } from '@/components/ui/status-badge'
import { buildWhatsappUrl, cn } from '@/lib/utils'
import { toast } from '@/hooks/use-toast'

export default function LeadsPage() {
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()

  const [showAdvanced, setShowAdvanced] = useState(
    Boolean(
      searchParams.get('tech') ||
        searchParams.get('missing_tech') ||
        searchParams.get('opportunity') ||
        searchParams.get('city') ||
        searchParams.get('min_score') ||
        searchParams.get('has_email') ||
        searchParams.get('has_cnpj')
    )
  )

  const [search, setSearch] = useState(searchParams.get('q') || '')
  const deferredSearch = useDeferredValue(search)
  const [selectedStatus, setSelectedStatus] = useState(searchParams.get('status') || 'all')
  const [selectedNiche, setSelectedNiche] = useState(searchParams.get('niche') || 'all')
  const [selectedPriority, setSelectedPriority] = useState(searchParams.get('priority') || 'all')
  const [cityFilter, setCityFilter] = useState(searchParams.get('city') || '')
  const [techFilter, setTechFilter] = useState(searchParams.get('tech') || '')
  const [missingTech, setMissingTech] = useState(searchParams.get('missing_tech') || '')
  const [opportunityFilter, setOpportunityFilter] = useState(searchParams.get('opportunity') || 'all')
  const [minScore, setMinScore] = useState(searchParams.get('min_score') || '')
  const [onlyWhatsapp, setOnlyWhatsapp] = useState(searchParams.get('has_whatsapp') === 'true')
  const [onlyEmail, setOnlyEmail] = useState(searchParams.get('has_email') === 'true')
  const [onlyCnpj, setOnlyCnpj] = useState(searchParams.get('has_cnpj') === 'true')

  const [selectedLead, setSelectedLead] = useState<Lead | null>(null)
  const [showImportModal, setShowImportModal] = useState(false)
  const [parsedLeads, setParsedLeads] = useState<Array<Partial<Lead>>>([])
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<{ importedCount: number; duplicateCount: number } | null>(null)

  const filters: LeadsFilterParams = {
    status: selectedStatus !== 'all' ? selectedStatus : undefined,
    niche: selectedNiche !== 'all' ? selectedNiche : undefined,
    priority: selectedPriority !== 'all' ? selectedPriority : undefined,
    city: cityFilter.trim() || undefined,
    tech: techFilter.trim() || undefined,
    missing_tech: missingTech.trim() || undefined,
    opportunity: opportunityFilter !== 'all' ? opportunityFilter : undefined,
    min_score: minScore || undefined,
    has_whatsapp: onlyWhatsapp ? true : undefined,
    has_email: onlyEmail ? true : undefined,
    has_cnpj: onlyCnpj ? true : undefined,
    q: deferredSearch.trim() || undefined,
  }

  const activeFilterCount = Object.values(filters).filter(Boolean).length

  function clearAllFilters() {
    setSearch('')
    setSelectedStatus('all')
    setSelectedNiche('all')
    setSelectedPriority('all')
    setCityFilter('')
    setTechFilter('')
    setMissingTech('')
    setOpportunityFilter('all')
    setMinScore('')
    setOnlyWhatsapp(false)
    setOnlyEmail(false)
    setOnlyCnpj(false)
    if (searchParams.toString()) setSearchParams({}, { replace: true })
  }

  const { data: presets } = useQuery({
    queryKey: queryKeys.presets,
    queryFn: hunterApi.getPresets,
    staleTime: 1000 * 60 * 10,
  })

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.leads(filters),
    queryFn: () => hunterApi.getLeads(filters),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      hunterApi.updateLead(id, { status }),
    onSuccess: (updated) => {
      setSelectedLead(updated)
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      queryClient.invalidateQueries({ queryKey: queryKeys.pipeline })
      toast.success('Status atualizado')
    },
    onError: (err: Error) => toast.error('Erro ao atualizar lead', err.message),
  })

  const deleteMutation = useMutation({
    mutationFn: hunterApi.deleteLead,
    onSuccess: () => {
      setSelectedLead(null)
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      queryClient.invalidateQueries({ queryKey: queryKeys.pipeline })
      toast.success('Lead removido')
    },
    onError: (err: Error) => toast.error('Erro ao remover lead', err.message),
  })

  const leads = data?.leads ? [...data.leads].reverse() : []

  function handleDownloadTemplate() {
    const headers = ['company', 'name', 'phone', 'whatsapp', 'email', 'city', 'website', 'niche']
    const sampleRow = ['Clínica Exemplo', 'Dr. João', '+5511999999999', '5511999999999', 'contato@exemplo.com.br', 'São Paulo', 'https://exemplo.com.br', 'clinicas_saude']
    const csvStr = '\uFEFF' + [headers.join(','), sampleRow.join(',')].join('\n')
    const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'hunter_leads_template.csv'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setImportResult(null)

    const reader = new FileReader()
    reader.onload = evt => {
      const text = evt.target?.result as string
      if (!text) return
      const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0)
      if (lines.length <= 1) return

      const delimiter = lines[0].includes(';') ? ';' : ','
      const headers = lines[0].split(delimiter).map(h => h.trim().toLowerCase().replace(/^["']|["']$/g, ''))

      const parsed = lines.slice(1).map(line => {
        const values = line.split(delimiter).map(v => v.trim().replace(/^["']|["']$/g, ''))
        const row: Record<string, string> = {}
        headers.forEach((h, i) => {
          row[h] = values[i] ?? ''
        })
        const company = row['company'] || row['empresa'] || row['nome'] || row['name'] || 'Sem Nome'
        return {
          company,
          name: row['name'] || row['nome'] || company,
          phone: row['telefone'] || row['phone'] || '',
          whatsapp: row['whatsapp'] || '',
          email: row['email'] || row['e-mail'] || '',
          city: row['cidade'] || row['city'] || '',
          website: row['site'] || row['website'] || '',
          niche: row['niche'] || row['nicho'] || '',
          source: 'csv_import',
        }
      })

      setParsedLeads(parsed)
    }
    reader.readAsText(file)
  }

  async function handleImportSubmit() {
    if (parsedLeads.length === 0) return
    setImporting(true)
    let importedCount = 0
    let duplicateCount = 0

    try {
      for (const item of parsedLeads) {
        const res = await hunterApi.createLead(item)
        if (res._duplicate) duplicateCount++
        else importedCount++
      }
      setImportResult({ importedCount, duplicateCount })
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      queryClient.invalidateQueries({ queryKey: queryKeys.pipeline })
    } catch (err) {
      toast.error('Erro na importação CSV', (err as Error).message)
    } finally {
      setImporting(false)
    }
  }

  async function handleExport(format: 'csv' | 'xlsx') {
    try {
      await hunterApi.downloadExport(format, 'segmented', filters)
      toast.success(`Arquivo ${format.toUpperCase()} exportado!`)
    } catch (err) {
      toast.error('Erro ao exportar', (err as Error).message)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Banco de Leads"
        subtitle={`${leads.length} leads encontrados`}
        title="Gerenciamento & Segmentação de Leads"
        description="Filtre por nicho, sistemas acoplados, lacunas digitais e exporte planilhas segmentadas direto da API."
        actions={
          <>
            <button type="button" onClick={handleDownloadTemplate} className="btn btn-ghost btn-sm text-xs text-primary border border-primary/20">
              <DownloadSimple size={16} /> Modelo CSV
            </button>
            <button type="button" onClick={() => setShowImportModal(true)} className="btn btn-secondary btn-sm text-xs">
              <Users size={16} /> Importar CSV
            </button>
            <button type="button" onClick={() => handleExport('csv')} disabled={leads.length === 0} className="btn btn-secondary btn-sm text-xs">
              <DownloadSimple size={16} /> CSV
            </button>
            <button type="button" onClick={() => handleExport('xlsx')} disabled={leads.length === 0} className="btn btn-primary btn-sm text-xs">
              <DownloadSimple size={16} /> XLSX Segmentado
            </button>
          </>
        }
      />

      {/* Segmented Filters Bar */}
      <div className="glass-panel p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-center">
          <div className="relative lg:col-span-2">
            <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Buscar empresa, cidade, CNPJ, WhatsApp..."
              className="input pl-9 text-xs"
            />
          </div>

          <select value={selectedNiche} onChange={e => setSelectedNiche(e.target.value)} className="input text-xs">
            <option value="all">Todos os Nichos</option>
            {(presets?.niches ?? []).map(n => (
              <option key={n.id} value={n.id}>{n.name}</option>
            ))}
          </select>

          <select value={selectedStatus} onChange={e => setSelectedStatus(e.target.value)} className="input text-xs">
            <option value="all">Todos os Status</option>
            <option value="new">Novo</option>
            <option value="enriched">Enriquecido</option>
            <option value="contacted">Contatado</option>
            <option value="responded">Respondeu</option>
            <option value="converted">Convertido</option>
            <option value="unsubscribed">Opt-out</option>
          </select>

          <select value={selectedPriority} onChange={e => setSelectedPriority(e.target.value)} className="input text-xs">
            <option value="all">Todas Prioridades</option>
            <option value="hot">Hot (70+)</option>
            <option value="warm">Warm (45-69)</option>
            <option value="cold">Cold (&lt; 45)</option>
          </select>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className={cn(
                'btn btn-sm flex-1 gap-1.5',
                showAdvanced ? 'btn-primary' : 'btn-secondary'
              )}
            >
              <Funnel size={14} />
              <span>Filtros{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
            </button>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="btn btn-ghost btn-sm p-1.5 text-text-muted hover:text-danger"
                title="Limpar filtros"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Expandable Advanced Segmentation Panel */}
        {showAdvanced && (
          <div className="pt-3 border-t border-border/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div className="field">
              <label className="label text-[11px]">Cidade</label>
              <input
                type="text"
                value={cityFilter}
                onChange={e => setCityFilter(e.target.value)}
                placeholder="Ex: São Paulo"
                className="input text-xs"
              />
            </div>

            <div className="field">
              <label className="label text-[11px]">Com Tecnologia / Sistema</label>
              <input
                type="text"
                value={techFilter}
                onChange={e => setTechFilter(e.target.value)}
                placeholder="Ex: WordPress, RD Station"
                className="input text-xs"
              />
            </div>

            <div className="field">
              <label className="label text-[11px]">Sem Tecnologia (Lacuna)</label>
              <input
                type="text"
                value={missingTech}
                onChange={e => setMissingTech(e.target.value)}
                placeholder="Ex: Meta Pixel, GA4"
                className="input text-xs"
              />
            </div>

            <div className="field">
              <label className="label text-[11px]">Tag de Oportunidade</label>
              <select value={opportunityFilter} onChange={e => setOpportunityFilter(e.target.value)} className="input text-xs">
                <option value="all">Qualquer oportunidade</option>
                {(presets?.opportunity_tags ?? []).map(tag => (
                  <option key={tag} value={tag}>{tag}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="label text-[11px]">Score Mínimo</label>
              <select value={minScore} onChange={e => setMinScore(e.target.value)} className="input text-xs">
                <option value="">Qualquer score</option>
                <option value="30">30+ pts</option>
                <option value="50">50+ pts</option>
                <option value="70">70+ pts (Hot)</option>
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-5 flex flex-wrap items-center gap-5 pt-1 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={onlyWhatsapp} onChange={e => setOnlyWhatsapp(e.target.checked)} />
                <span>Somente com WhatsApp</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={onlyEmail} onChange={e => setOnlyEmail(e.target.checked)} />
                <span>Somente com E-mail</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={onlyCnpj} onChange={e => setOnlyCnpj(e.target.checked)} />
                <span>Somente com CNPJ</span>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="glass-panel overflow-hidden">
        {isLoading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3, 4].map(n => <div key={n} className="h-12 bg-surface-elevated/40 rounded-lg animate-pulse" />)}
          </div>
        ) : leads.length === 0 ? (
          <div className="empty-state py-16">
            <Users size={40} className="empty-state-icon text-text-muted/40" />
            <p className="empty-state-title">Nenhum lead encontrado</p>
            <p className="empty-state-description">Ajuste os filtros ou inicie uma busca no módulo Hunter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-border/40 bg-surface-elevated/30 text-text-muted uppercase text-[10px] tracking-wider">
                  <th className="p-3 pl-4">Empresa</th>
                  <th className="p-3">Cidade</th>
                  <th className="p-3">WhatsApp / Tel</th>
                  <th className="p-3">Sistemas / Stack</th>
                  <th className="p-3">Score</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 pr-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {leads.map(lead => (
                  <tr
                    key={lead.id}
                    onClick={() => setSelectedLead(lead)}
                    className="hover:bg-surface-elevated/30 cursor-pointer transition-colors"
                  >
                    <td className="p-3 pl-4">
                      <p className="font-semibold text-text">{lead.company || lead.name}</p>
                      {lead.cnpj && <p className="text-[10px] text-text-muted font-mono">{lead.cnpj}</p>}
                    </td>
                    <td className="p-3 text-text-muted">{lead.city ?? '—'}</td>
                    <td className="p-3 font-mono text-text">{lead.whatsapp || lead.phone || '—'}</td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1 max-w-[200px]">
                        {(lead.systems_detected?.length ? lead.systems_detected : lead.tech_stack ?? [])
                          .slice(0, 3)
                          .map(t => (
                            <span key={t} className="tag-chip text-[10px]">{t}</span>
                          ))}
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-1.5">
                        <PriorityBadge priority={lead.outreach_priority} />
                        {lead.lead_score !== null && lead.lead_score !== undefined ? (
                          <span className="font-bold text-text">{lead.lead_score}</span>
                        ) : null}
                      </div>
                    </td>
                    <td className="p-3"><LeadStatusBadge status={lead.status} /></td>
                    <td className="p-3 pr-4 text-right">
                      <Link
                        to={`/app/leads/${lead.id}`}
                        onClick={e => e.stopPropagation()}
                        className="btn btn-ghost btn-sm text-primary gap-1"
                      >
                        Raio-X <ArrowUpRight size={14} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Lead Inspector Drawer */}
      <Modal
        open={Boolean(selectedLead)}
        onClose={() => setSelectedLead(null)}
        title="Resumo do Lead"
        variant="drawer"
        maxWidth="md"
      >
        {selectedLead && (
          <div className="space-y-4 text-xs">
            <div>
              <span className="text-[10px] uppercase font-bold text-text-muted">Empresa</span>
              <p className="text-base font-bold text-text mt-0.5">{selectedLead.company || selectedLead.name}</p>
            </div>

            {selectedLead.city && (
              <div className="flex items-center gap-2 text-text">
                <MapPin size={16} className="text-primary shrink-0" />
                <span>{selectedLead.city} {selectedLead.address ? `— ${selectedLead.address}` : ''}</span>
              </div>
            )}

            {(selectedLead.whatsapp || selectedLead.phone) && (
              <div className="flex items-center justify-between gap-2 text-text">
                <span className="flex items-center gap-2 font-mono">
                  <Phone size={16} className="text-success shrink-0" />
                  {selectedLead.whatsapp || selectedLead.phone}
                </span>
                {buildWhatsappUrl(selectedLead.whatsapp || selectedLead.phone) && (
                  <a
                    href={buildWhatsappUrl(selectedLead.whatsapp || selectedLead.phone)!}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-sm bg-success/15 text-success border border-success/30 gap-1"
                  >
                    <WhatsappLogo size={14} weight="fill" /> WhatsApp
                  </a>
                )}
              </div>
            )}

            {selectedLead.website && (
              <div className="flex items-center gap-2 text-text">
                <Globe size={16} className="text-primary shrink-0" />
                <a href={selectedLead.website} target="_blank" rel="noreferrer" className="text-primary hover:underline truncate">
                  {selectedLead.website}
                </a>
              </div>
            )}

            {selectedLead.rating && (
              <div className="flex items-center gap-2">
                <Star size={16} className="text-warning" weight="fill" />
                <span className="font-bold text-text">{selectedLead.rating} ★</span>
                <span className="text-text-muted">({selectedLead.reviews ?? 0} avaliações)</span>
              </div>
            )}

            {selectedLead.pain_hypothesis && (
              <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 text-primary">
                {selectedLead.pain_hypothesis}
              </div>
            )}

            <div className="pt-3 border-t border-border/40 space-y-2">
              <label className="text-[10px] uppercase font-bold text-text-muted block">Status do Lead</label>
              <select
                value={selectedLead.status}
                disabled={statusMutation.isPending}
                onChange={e => statusMutation.mutate({ id: selectedLead.id, status: e.target.value })}
                className="input text-xs"
              >
                <option value="new">Novo</option>
                <option value="enriched">Enriquecido</option>
                <option value="contacted">Contatado</option>
                <option value="responded">Respondeu</option>
                <option value="converted">Convertido</option>
                <option value="unsubscribed">Opt-out</option>
              </select>
            </div>

            <div className="pt-4 border-t border-border/40 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => deleteMutation.mutate(selectedLead.id)}
                className="btn btn-danger-ghost btn-sm gap-1"
              >
                <Trash size={14} /> Excluir
              </button>
              <Link to={`/app/leads/${selectedLead.id}`} className="btn btn-primary btn-sm gap-1">
                Abrir Raio-X Completo <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        )}
      </Modal>

      {/* CSV Import Modal */}
      <Modal
        open={showImportModal}
        onClose={() => {
          setShowImportModal(false)
          setParsedLeads([])
          setImportResult(null)
        }}
        title="Importar Leads via CSV (com Dedup)"
        maxWidth="xl"
      >
        {importResult ? (
          <div className="p-4 rounded-xl bg-success/15 border border-success/30 space-y-2 text-xs">
            <p className="font-bold text-success text-sm">Importação Concluída!</p>
            <p>Importados: <strong>{importResult.importedCount}</strong></p>
            <p className="text-text-muted">Duplicados ignorados: <strong>{importResult.duplicateCount}</strong></p>
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <div className="field">
              <label className="label">Selecione o arquivo (.csv)</label>
              <input type="file" accept=".csv" onChange={handleFileChange} className="input font-mono" />
            </div>

            {parsedLeads.length > 0 && (
              <p className="font-semibold text-text">
                {parsedLeads.length} registros prontos para envio à Hunter API.
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowImportModal(false)} className="btn btn-secondary btn-sm">
                Cancelar
              </button>
              <button
                type="button"
                disabled={importing || parsedLeads.length === 0}
                onClick={handleImportSubmit}
                className="btn btn-primary btn-sm"
              >
                {importing ? 'Importando...' : `Importar ${parsedLeads.length} Leads`}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
