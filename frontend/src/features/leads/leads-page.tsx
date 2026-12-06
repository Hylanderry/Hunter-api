import { useState, useDeferredValue } from 'react'
import { Link } from 'react-router-dom'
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
} from '@phosphor-icons/react'
import { hunterApi, queryKeys, type Lead, type LeadsFilterParams } from '@/lib/api'
import { PageHeader } from '@/components/ui/page-header'
import { Modal } from '@/components/ui/modal'
import { LeadStatusBadge, PriorityBadge } from '@/components/ui/status-badge'
import { buildWhatsappUrl } from '@/lib/utils'
import { toast } from '@/hooks/use-toast'

export default function LeadsPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [selectedStatus, setSelectedStatus] = useState<string>('all')
  const [selectedNiche, setSelectedNiche] = useState<string>('all')
  const [missingTech, setMissingTech] = useState('')
  const [onlyWhatsapp, setOnlyWhatsapp] = useState(false)
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null)

  // CSV Import Modal State
  const [showImportModal, setShowImportModal] = useState(false)
  const [parsedLeads, setParsedLeads] = useState<Array<Partial<Lead>>>([])
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<{ importedCount: number; duplicateCount: number } | null>(null)

  const filters: LeadsFilterParams = {
    status: selectedStatus !== 'all' ? selectedStatus : undefined,
    niche: selectedNiche !== 'all' ? selectedNiche : undefined,
    missing_tech: missingTech.trim() || undefined,
    has_whatsapp: onlyWhatsapp ? true : undefined,
    q: deferredSearch.trim() || undefined,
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

  const leads = data?.leads ?? []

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
        description="Filtre por nicho, tecnologias ausentes, WhatsApp e exporte planilhas segmentadas direto da API."
        actions={
          <>
            <button onClick={handleDownloadTemplate} className="btn btn-ghost btn-sm text-xs text-primary border border-primary/20">
              <DownloadSimple size={16} /> Modelo CSV
            </button>
            <button onClick={() => setShowImportModal(true)} className="btn btn-secondary btn-sm text-xs">
              <Users size={16} /> Importar CSV
            </button>
            <button onClick={() => handleExport('csv')} disabled={leads.length === 0} className="btn btn-secondary btn-sm text-xs">
              <DownloadSimple size={16} /> CSV
            </button>
            <button onClick={() => handleExport('xlsx')} disabled={leads.length === 0} className="btn btn-primary btn-sm text-xs">
              <DownloadSimple size={16} /> XLSX Segmentado
            </button>
          </>
        }
      />

      {/* Filters Bar */}
      <div className="glass-panel p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-center">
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

        <select value={selectedStatus} onChange={e => setSelectedStatus(e.target.value)} className="input text-xs">
          <option value="all">Todos os Status</option>
          <option value="new">Novo</option>
          <option value="enriched">Enriquecido</option>
          <option value="contacted">Contatado</option>
          <option value="replied">Respondeu</option>
          <option value="converted">Convertido</option>
        </select>

        <select value={selectedNiche} onChange={e => setSelectedNiche(e.target.value)} className="input text-xs">
          <option value="all">Todos os Nichos</option>
          {(presets?.niches ?? []).map(n => (
            <option key={n.id} value={n.id}>{n.name}</option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={missingTech}
            onChange={e => setMissingTech(e.target.value)}
            placeholder="Sem tech (ex: Pixel)"
            className="input text-xs flex-1"
          />
          <label className="flex items-center gap-1.5 text-xs shrink-0 cursor-pointer">
            <input type="checkbox" checked={onlyWhatsapp} onChange={e => setOnlyWhatsapp(e.target.checked)} />
            <span>WA</span>
          </label>
        </div>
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
                <option value="replied">Respondeu</option>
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
