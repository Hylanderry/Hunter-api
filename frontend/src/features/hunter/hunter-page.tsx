import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Sparkle,
  Plus,
  X,
  Sliders,
  CheckCircle,
  Warning,
  Globe,
  Crosshair,
  IdentificationCard,
} from '@phosphor-icons/react'
import { hunterApi, queryKeys, type InspectWebsiteResult } from '@/lib/api'
import { PageHeader } from '@/components/ui/page-header'
import { PriorityBadge } from '@/components/ui/status-badge'
import { toast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'

export default function HunterPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<'discover' | 'inspect'>('discover')

  // Load presets from backend
  const { data: presets } = useQuery({
    queryKey: queryKeys.presets,
    queryFn: hunterApi.getPresets,
  })

  // ── Discover / Segmented Job State ──
  const [niche, setNiche] = useState<string>('clinicas_saude')
  const [queryText, setQueryText] = useState('Clínica Odontológica')
  const [location, setLocation] = useState('São Paulo, SP')
  const [zoneInput, setZoneInput] = useState('')
  const [zones, setZones] = useState<string[]>([])
  const [sources, setSources] = useState<string[]>(['google_maps', 'serp_dorks'])
  const [channels, setChannels] = useState<string[]>(['web', 'instagram'])
  const [targetSystem, setTargetSystem] = useState('')
  const [maxResults, setMaxResults] = useState(30)
  const [concurrency, setConcurrency] = useState(3)
  const [checkSubdomains, setCheckSubdomains] = useState(true)
  const [minRating, setMinRating] = useState(4.0)
  const [hasWhatsapp, setHasWhatsapp] = useState(true)
  const [hasEmail, setHasEmail] = useState(false)
  const [missingTechInput, setMissingTechInput] = useState('Meta Pixel')
  const [dorksPreview, setDorksPreview] = useState<string[]>([])

  // ── Inspector / CNPJ State ──
  const [inspectUrl, setInspectUrl] = useState('')
  const [inspectSave, setInspectSave] = useState(true)
  const [inspectResult, setInspectResult] = useState<InspectWebsiteResult | null>(null)
  const [cnpjInput, setCnpjInput] = useState('')
  const [cnpjResult, setCnpjResult] = useState<Record<string, unknown> | null>(null)

  const createJobMutation = useMutation({
    mutationFn: hunterApi.createScrapeJob,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.jobs })
      toast.success('Job enfileirado!', `ID ${res.job_id} iniciado em background.`)
      navigate('/app/hunter/jobs')
    },
    onError: (err: Error) => {
      toast.error('Erro ao iniciar job', err.message)
    },
  })

  const previewDorksMutation = useMutation({
    mutationFn: hunterApi.previewDorks,
    onSuccess: (res) => setDorksPreview(res.dorks),
    onError: (err: Error) => toast.error('Erro ao gerar Dorks', err.message),
  })

  const inspectMutation = useMutation({
    mutationFn: hunterApi.inspectWebsite,
    onSuccess: (res) => {
      const data = 'lead' in res && res.lead ? (res as unknown as { lead: InspectWebsiteResult; enrichment?: InspectWebsiteResult }).enrichment || (res.lead as unknown as InspectWebsiteResult) : res
      setInspectResult(data)
      if (inspectSave) {
        queryClient.invalidateQueries({ queryKey: queryKeys.leads({}) })
        queryClient.invalidateQueries({ queryKey: queryKeys.pipeline })
      }
      toast.success('Inspeção concluída', 'Site e sistemas analisados com sucesso.')
    },
    onError: (err: Error) => toast.error('Falha na inspeção', err.message),
  })

  const cnpjMutation = useMutation({
    mutationFn: hunterApi.lookupCnpj,
    onSuccess: (res) => setCnpjResult(res),
    onError: (err: Error) => toast.error('Erro na consulta CNPJ', err.message),
  })

  function toggleArrayValue(list: string[], value: string, setter: (v: string[]) => void) {
    setter(list.includes(value) ? list.filter((i) => i !== value) : [...list, value])
  }

  function handleAddZone() {
    const z = zoneInput.trim()
    if (z && !zones.includes(z)) {
      setZones([...zones, z])
      setZoneInput('')
    }
  }

  function handleNicheChange(nextId: string) {
    setNiche(nextId)
    const found = presets?.niches.find((n) => n.id === nextId)
    if (found) setQueryText(found.defaultSearchTerm)
  }

  function handleStartJob() {
    if (!queryText.trim() && !niche && !targetSystem) {
      toast.warning('Informe um termo de busca, nicho ou sistema alvo.')
      return
    }
    if (sources.length === 0) {
      toast.warning('Selecione ao menos uma fonte (Google Maps ou SERP Dorks).')
      return
    }

    const missingTech = missingTechInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    createJobMutation.mutate({
      mode: 'discover',
      niche: niche || null,
      query: queryText.trim(),
      location: location.trim(),
      zones,
      sources,
      channels,
      targetSystem: targetSystem.trim() || null,
      maxResults,
      concurrency,
      checkSubdomains,
      lookupCnpj: true,
      validateEmails: true,
      filters: {
        minRating: minRating > 0 ? minRating : undefined,
        hasWhatsapp: hasWhatsapp ? true : undefined,
        hasEmail: hasEmail ? true : undefined,
        missingTech: missingTech.length > 0 ? missingTech : undefined,
      },
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Motor de Captação"
        subtitle="Google Maps + SERP Dorks + Raio-X CNPJ/Sistemas"
        title="Módulo Hunter — Prospecção Segmentada"
        description="Configure buscas por nicho, bairros e lacunas tecnológicas ou faça o Raio-X instantâneo de qualquer site."
      />

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border/40 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('discover')}
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors',
            activeTab === 'discover'
              ? 'bg-primary/15 text-primary border border-primary/20'
              : 'text-text-muted hover:text-text hover:bg-surface-elevated/40'
          )}
        >
          <Sparkle size={16} weight="fill" /> Busca Segmentada (Jobs)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('inspect')}
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors',
            activeTab === 'inspect'
              ? 'bg-primary/15 text-primary border border-primary/20'
              : 'text-text-muted hover:text-text hover:bg-surface-elevated/40'
          )}
        >
          <Crosshair size={16} /> Raio-X de Site & CNPJ
        </button>
      </div>

      {activeTab === 'discover' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 cols */}
          <div className="lg:col-span-2 glass-panel p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="field">
                <label className="label">1. Preset de Nicho</label>
                <select
                  value={niche}
                  onChange={(e) => handleNicheChange(e.target.value)}
                  className="input text-xs"
                >
                  <option value="">Personalizado / Livre</option>
                  {presets?.niches.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label className="label">Termo / Palavra-chave Principal</label>
                <input
                  type="text"
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  placeholder="Ex: Clínica Odontológica, Imobiliária..."
                  className="input text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="field">
                <label className="label">2. Cidade / Estado / País</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Ex: São Paulo, SP ou Austin, TX"
                  className="input text-xs"
                />
              </div>

              <div className="field">
                <label className="label">Zonas / Bairros (Multiplica resultados no Maps)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={zoneInput}
                    onChange={(e) => setZoneInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddZone())}
                    placeholder="Ex: Pinheiros, Moema..."
                    className="input flex-1 text-xs"
                  />
                  <button type="button" onClick={handleAddZone} className="btn btn-secondary btn-sm">
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            </div>

            {zones.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {zones.map((z) => (
                  <span
                    key={z}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs text-primary font-medium"
                  >
                    {z}
                    <button
                      type="button"
                      onClick={() => setZones(zones.filter((item) => item !== z))}
                      className="hover:text-danger"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Quantity & Concurrency */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/40">
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="label mb-0">3. Limite do Job (até 200)</label>
                  <span className="text-xs font-bold text-primary">{maxResults} empresas</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={200}
                  step={5}
                  value={maxResults}
                  onChange={(e) => setMaxResults(Number(e.target.value))}
                  className="w-full accent-primary cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="label mb-0">Workers Paralelos</label>
                  <span className="text-xs font-bold text-primary">{concurrency}x</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={8}
                  step={1}
                  value={concurrency}
                  onChange={(e) => setConcurrency(Number(e.target.value))}
                  className="w-full accent-primary cursor-pointer"
                />
              </div>
            </div>

            {/* Segmentation Filters */}
            <div className="space-y-3 pt-3 border-t border-border/40">
              <div className="flex items-center gap-2 text-xs font-semibold text-text">
                <Sliders size={16} className="text-primary" />
                <span>Filtros de Segmentação & Oportunidade</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="field">
                  <label className="label">Nota Mínima Google</label>
                  <select
                    value={minRating}
                    onChange={(e) => setMinRating(Number(e.target.value))}
                    className="input text-xs"
                  >
                    <option value={0}>Qualquer nota</option>
                    <option value={3.5}>3.5+ Estrelas</option>
                    <option value={4.0}>4.0+ Estrelas</option>
                    <option value={4.5}>4.5+ Estrelas</option>
                  </select>
                </div>

                <div className="field">
                  <label className="label">Tecnologias Ausentes (separadas por vírgula)</label>
                  <input
                    type="text"
                    value={missingTechInput}
                    onChange={(e) => setMissingTechInput(e.target.value)}
                    placeholder="Ex: Meta Pixel, RD Station"
                    className="input text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-5 pt-1 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasWhatsapp}
                    onChange={(e) => setHasWhatsapp(e.target.checked)}
                    className="rounded border-border text-primary"
                  />
                  <span>Exigir WhatsApp</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasEmail}
                    onChange={(e) => setHasEmail(e.target.checked)}
                    className="rounded border-border text-primary"
                  />
                  <span>Exigir E-mail</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checkSubdomains}
                    onChange={(e) => setCheckSubdomains(e.target.checked)}
                    className="rounded border-border text-primary"
                  />
                  <span>Detectar subdomínios de sistemas</span>
                </label>
              </div>
            </div>
          </div>

          {/* Right Column: Sources, Dorks & Launch */}
          <div className="space-y-6">
            <div className="glass-panel p-6 space-y-4">
              <h2 className="text-sm font-bold text-text border-b border-border/40 pb-2">Fontes & Canais</h2>

              <div className="space-y-2 text-xs">
                <p className="text-[11px] font-semibold text-text-muted uppercase">Fontes</p>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sources.includes('google_maps')}
                    onChange={() => toggleArrayValue(sources, 'google_maps', setSources)}
                  />
                  <span>Google Maps (Headless)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sources.includes('serp_dorks')}
                    onChange={() => toggleArrayValue(sources, 'serp_dorks', setSources)}
                  />
                  <span>SERP Dorks Segmentados</span>
                </label>
              </div>

              <div className="space-y-2 text-xs pt-2 border-t border-border/30">
                <p className="text-[11px] font-semibold text-text-muted uppercase">Canais Dorks</p>
                <div className="grid grid-cols-2 gap-2">
                  {['web', 'instagram', 'linkedin', 'subdomains'].map((ch) => (
                    <label key={ch} className="flex items-center gap-2 cursor-pointer capitalize">
                      <input
                        type="checkbox"
                        checked={channels.includes(ch)}
                        onChange={() => toggleArrayValue(channels, ch, setChannels)}
                      />
                      <span>{ch}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="field pt-2 border-t border-border/30">
                <label className="label">Filtrar Sistema Específico (Opcional)</label>
                <select
                  value={targetSystem}
                  onChange={(e) => setTargetSystem(e.target.value)}
                  className="input text-xs"
                >
                  <option value="">Qualquer sistema</option>
                  {presets?.system_footprints.map((sys) => (
                    <option key={sys} value={sys}>
                      {sys}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() =>
                  previewDorksMutation.mutate({
                    niche: niche || null,
                    query: queryText,
                    location,
                    targetSystem: targetSystem || null,
                    channels,
                  })
                }
                disabled={previewDorksMutation.isPending}
                className="btn btn-secondary btn-sm w-full justify-center"
              >
                {previewDorksMutation.isPending ? 'Gerando...' : 'Pré-visualizar Dorks'}
              </button>

              {dorksPreview.length > 0 && (
                <div className="p-2.5 rounded-lg bg-bg/70 border border-border/40 space-y-1 max-h-36 overflow-y-auto">
                  {dorksPreview.map((d) => (
                    <p key={d} className="text-[10px] font-mono text-primary break-all">
                      {d}
                    </p>
                  ))}
                </div>
              )}

              <button
                type="button"
                disabled={createJobMutation.isPending}
                onClick={handleStartJob}
                className="btn btn-primary btn-md w-full justify-center gap-2 shadow-lg shadow-primary/25"
              >
                <Sparkle size={18} weight="fill" />
                <span>{createJobMutation.isPending ? 'Enfileirando...' : 'Iniciar Job Segmentado'}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* ── Instant Inspector & CNPJ Lookup Tab ── */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-panel p-6 space-y-4">
            <h2 className="text-base font-bold text-text flex items-center gap-2">
              <Globe size={18} className="text-primary" /> Raio-X Profundo de Site / Sistema
            </h2>
            <p className="text-xs text-text-muted">
              Crawleia Home + subpáginas de contato/privacidade, detecta mais de 95 sistemas, WhatsApp, CNPJ e subdomínios.
            </p>

            <div className="flex gap-2">
              <input
                type="url"
                value={inspectUrl}
                onChange={(e) => setInspectUrl(e.target.value)}
                placeholder="https://empresa.com.br"
                className="input flex-1 text-xs"
              />
              <button
                type="button"
                disabled={inspectMutation.isPending || !inspectUrl.trim()}
                onClick={() =>
                  inspectMutation.mutate({
                    url: inspectUrl.trim(),
                    maxPages: 4,
                    checkSubdomains: true,
                    lookupCnpj: true,
                    saveLead: inspectSave,
                  })
                }
                className="btn btn-primary btn-md"
              >
                {inspectMutation.isPending ? 'Analisando...' : 'Inspecionar'}
              </button>
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={inspectSave}
                onChange={(e) => setInspectSave(e.target.checked)}
              />
              <span>Salvar resultado automaticamente no Banco de Leads</span>
            </label>

            {inspectResult && (
              <div className="p-4 rounded-xl bg-surface/80 border border-border/60 space-y-3 text-xs">
                {inspectResult.enrichment_error ? (
                  <div className="flex items-center gap-2 text-danger">
                    <Warning size={16} />
                    <span>{inspectResult.enrichment_error}</span>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-text truncate">
                        {inspectResult.page_title || inspectResult.root_domain}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <PriorityBadge priority={inspectResult.outreach_priority} />
                        <span className="badge badge-primary">Score {inspectResult.lead_score ?? 0}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-text-muted">E-mail:</span>{' '}
                        <strong className="text-text">{inspectResult.email_found || '—'}</strong>
                      </div>
                      <div>
                        <span className="text-text-muted">WhatsApp:</span>{' '}
                        <strong className="text-success">{inspectResult.whatsapp || '—'}</strong>
                      </div>
                      <div>
                        <span className="text-text-muted">CNPJ:</span>{' '}
                        <strong className="text-text">{inspectResult.cnpj || '—'}</strong>
                      </div>
                      <div>
                        <span className="text-text-muted">Nicho:</span>{' '}
                        <strong className="text-text">{inspectResult.niche_name || '—'}</strong>
                      </div>
                    </div>

                    {inspectResult.tech_stack && inspectResult.tech_stack.length > 0 && (
                      <div className="space-y-1">
                        <span className="text-[11px] text-text-muted">Tecnologias & Sistemas:</span>
                        <div className="flex flex-wrap gap-1">
                          {inspectResult.tech_stack.map((t) => (
                            <span key={t} className="badge badge-default text-[10px]">
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {inspectResult.subdomains && inspectResult.subdomains.length > 0 && (
                      <div className="space-y-1">
                        <span className="text-[11px] text-text-muted">Subdomínios Descobertos:</span>
                        <div className="flex flex-wrap gap-1">
                          {inspectResult.subdomains.map((s) => (
                            <span key={s} className="badge badge-primary text-[10px] font-mono">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {inspectResult.pain_hypothesis && (
                      <div className="p-2.5 rounded-lg bg-primary/10 border border-primary/20 text-[11px] text-text">
                        <strong className="text-primary">Pitch Sugerido: </strong>
                        {inspectResult.pain_hypothesis}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="glass-panel p-6 space-y-4">
            <h2 className="text-base font-bold text-text flex items-center gap-2">
              <IdentificationCard size={18} className="text-primary" /> Consulta Rápida de CNPJ & Sócios (QSA)
            </h2>
            <p className="text-xs text-text-muted">
              Valida dígito verificador e consulta Razão Social, Porte, CNAE e Sócios-Administradores gratuitamente.
            </p>

            <div className="flex gap-2">
              <input
                type="text"
                value={cnpjInput}
                onChange={(e) => setCnpjInput(e.target.value)}
                placeholder="00.000.000/0001-00"
                className="input flex-1 text-xs font-mono"
              />
              <button
                type="button"
                disabled={cnpjMutation.isPending || !cnpjInput.trim()}
                onClick={() => cnpjMutation.mutate(cnpjInput.trim())}
                className="btn btn-secondary btn-md"
              >
                {cnpjMutation.isPending ? 'Consultando...' : 'Consultar'}
              </button>
            </div>

            {cnpjResult && (
              <div className="p-4 rounded-xl bg-surface/80 border border-border/60 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-success font-semibold">
                  <CheckCircle size={16} />
                  <span>{String(cnpjResult.razao_social || cnpjResult.cnpj || 'Resultado')}</span>
                </div>
                <pre className="p-3 rounded-lg bg-bg text-[11px] font-mono text-text-muted overflow-x-auto max-h-72">
                  {JSON.stringify(cnpjResult, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
