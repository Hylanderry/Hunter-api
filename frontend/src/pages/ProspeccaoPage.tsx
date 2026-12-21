import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Filter,
  Globe,
  MailCheck,
  Play,
  Radar,
  ShieldCheck,
  SlidersHorizontal,
  X,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useCampaigns, useCreateJobMutation, usePresets, useScrapeJobs } from '@/hooks/useHunterData';
import { hunterApi } from '@/lib/hunterApi';
import { cn } from '@/lib/utils';
import { useStudioUIStore } from '@/stores/studioStore';
import type { CnpjDetails, EmailValidationResult, ScrapeJob, WebsiteInspection } from '@/types/hunter';

type TriState = 'neutral' | 'yes' | 'no';
const MODAL_EASE = [0.22, 1, 0.36, 1] as const;

const SOCIAL_NETWORKS = [
  { id: 'instagram', label: 'Instagram' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'youtube', label: 'YouTube' },
] as const;

function triToBool(val: TriState): boolean | undefined {
  if (val === 'yes') return true;
  if (val === 'no') return false;
  return undefined;
}

export default function ProspeccaoPage() {
  const navigate = useNavigate();
  const { selectedCampaignId } = useStudioUIStore();
  const campaignsQuery = useCampaigns();
  const activeCampaign = (campaignsQuery.data?.campaigns || []).find((c) => c.id === selectedCampaignId);
  const presets = usePresets();
  const jobsQuery = useScrapeJobs(selectedCampaignId);
  const createJob = useCreateJobMutation();

  // Tab 1: Nova Busca Segmentada + Filtros Completos + Dorks Preview
  const [query, setQuery] = useState(activeCampaign?.query || 'Clínica de Estética');
  const [location, setLocation] = useState(activeCampaign?.location || 'São Paulo, SP');
  const [niche, setNiche] = useState<string>(activeCampaign?.niche || 'auto');
  const [unlimitedLeads, setUnlimitedLeads] = useState(false);
  const [maxResults, setMaxResults] = useState('50');
  const [enrichWebsites, setEnrichWebsites] = useState(true);
  const [validateEmails, setValidateEmails] = useState(true);

  // Filtros Avançados de Segmentação
  const [minRating, setMinRating] = useState('');
  const [maxRating, setMaxRating] = useState('');
  const [minReviews, setMinReviews] = useState('');
  const [maxReviews, setMaxReviews] = useState('');
  const [hasPhone, setHasPhone] = useState<TriState>('neutral');
  const [hasWhatsapp, setHasWhatsapp] = useState<TriState>('neutral');
  const [hasEmail, setHasEmail] = useState<TriState>('neutral');
  const [hasWebsite, setHasWebsite] = useState<TriState>('neutral');
  const [hasSocial, setHasSocial] = useState<TriState>('neutral');
  const [hasCnpj, setHasCnpj] = useState<TriState>('neutral');
  const [requiredSocials, setRequiredSocials] = useState<string[]>([]);

  const [dorksLoading, setDorksLoading] = useState(false);
  const [dorksList, setDorksList] = useState<string[]>([]);
  const [cronBusy, setCronBusy] = useState(false);
  const [segPopupJob, setSegPopupJob] = useState<ScrapeJob | null>(null);
  const [dismissedJobIds, setDismissedJobIds] = useState<string[]>([]);

  // Tab 2: Raio-X de Site & Consulta CNPJ
  const [inspectUrl, setInspectUrl] = useState('');
  const [inspectLoading, setInspectLoading] = useState(false);
  const [inspectResult, setInspectResult] = useState<WebsiteInspection | null>(null);
  const [cnpjInput, setCnpjInput] = useState('');
  const [cnpjLoading, setCnpjLoading] = useState(false);
  const [cnpjResult, setCnpjResult] = useState<CnpjDetails | null>(null);

  // Tab 3: Validador de E-mail (Unitário + Lote)
  const [emailInput, setEmailInput] = useState('');
  const [strictMode, setStrictMode] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailResult, setEmailResult] = useState<EmailValidationResult | null>(null);
  const [batchInput, setBatchInput] = useState('');
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchResults, setBatchResults] = useState<{
    total: number;
    valid: number;
    invalid: number;
    results: EmailValidationResult[];
  } | null>(null);

  const jobs = jobsQuery.data?.jobs || [];
  const exhaustedJob = jobs.find((j) => j.status === 'completed' && j.exhaustion_state === 'city_exhausted');

  useEffect(() => {
    const strictJob = jobs.find(
      (j) =>
        j.status === 'completed' &&
        j.exhaustion_state === 'segmentation_too_strict' &&
        !dismissedJobIds.includes(j.id),
    );
    if (strictJob) setSegPopupJob(strictJob);
  }, [jobs, dismissedJobIds]);

  const buildFiltersPayload = () => {
    const filters: Record<string, unknown> = {};
    if (minRating !== '') filters.minRating = Number(minRating);
    if (maxRating !== '') filters.maxRating = Number(maxRating);
    if (minReviews !== '') filters.minReviews = Number(minReviews);
    if (maxReviews !== '') filters.maxReviews = Number(maxReviews);
    if (hasPhone !== 'neutral') filters.hasPhone = triToBool(hasPhone);
    if (hasWhatsapp !== 'neutral') filters.hasWhatsapp = triToBool(hasWhatsapp);
    if (hasEmail !== 'neutral') filters.hasEmail = triToBool(hasEmail);
    if (hasWebsite !== 'neutral') filters.hasWebsite = triToBool(hasWebsite);
    if (hasSocial !== 'neutral') filters.hasSocial = triToBool(hasSocial);
    if (hasCnpj !== 'neutral') filters.hasCnpj = triToBool(hasCnpj);
    if (requiredSocials.length > 0) filters.requiredSocials = requiredSocials;
    return filters;
  };

  const resetFiltersToNeutral = () => {
    setMinRating('');
    setMaxRating('');
    setMinReviews('');
    setMaxReviews('');
    setHasPhone('neutral');
    setHasWhatsapp('neutral');
    setHasEmail('neutral');
    setHasWebsite('neutral');
    setHasSocial('neutral');
    setHasCnpj('neutral');
    setRequiredSocials([]);
  };

  const toggleSocial = (id: string) => {
    setRequiredSocials((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleStartJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      toast.error('Informe o termo ou segmento da busca.');
      return;
    }
    try {
      const res = await createJob.mutateAsync({
        campaignId: selectedCampaignId || null,
        query: query.trim(),
        location: location.trim(),
        niche: niche === 'auto' ? null : niche,
        maxResults: unlimitedLeads ? 0 : Math.min(1000, Math.max(1, Number(maxResults) || 50)),
        sources: ['google_maps', 'serp_dorks'],
        enrichWebsites,
        validateEmails,
        filters: buildFiltersPayload(),
      });
      toast.success(`Job ${res.job?.id || ''} iniciado na fila.`);
      navigate('/jobs');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao iniciar job');
    }
  };

  const handleRelaxAndRetry = async () => {
    if (!segPopupJob) return;
    setDismissedJobIds((prev) => [...prev, segPopupJob.id]);
    setSegPopupJob(null);
    resetFiltersToNeutral();
    try {
      await createJob.mutateAsync({
        campaignId: selectedCampaignId || null,
        query: query.trim(),
        location: location.trim(),
        niche: niche === 'auto' ? null : niche,
        maxResults: unlimitedLeads ? 0 : Math.min(1000, Math.max(1, Number(maxResults) || 50)),
        sources: ['google_maps', 'serp_dorks'],
        enrichWebsites,
        validateEmails,
        filters: {},
      });
      toast.success('Filtros relaxados e nova coleta iniciada.');
      navigate('/jobs');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao reexecutar');
    }
  };

  const handleScheduleCron = async (type: 'collect' | 'enrich_ai') => {
    setCronBusy(true);
    try {
      await hunterApi.createCron({
        campaign_id: selectedCampaignId || null,
        name:
          type === 'collect'
            ? `Coleta Contínua · ${query.trim() || activeCampaign?.name || 'Geral'}`
            : `Enriquecimento + IA · ${activeCampaign?.name || 'Geral'}`,
        type,
        interval_minutes: type === 'collect' ? 60 : 30,
        query: query.trim(),
        location: location.trim(),
        niche: niche === 'auto' ? null : niche,
        maxResults: unlimitedLeads ? 0 : Math.min(1000, Math.max(1, Number(maxResults) || 50)),
        filters: buildFiltersPayload(),
      });
      toast.success(
        type === 'collect'
          ? 'Cron de coleta anti-duplicação ativado.'
          : 'Cron de enriquecimento + memória IA ativado.',
      );
      navigate('/jobs');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao agendar cron');
    } finally {
      setCronBusy(false);
    }
  };

  const handlePreviewDorks = async () => {
    setDorksLoading(true);
    try {
      const res = await hunterApi.previewDorks({
        niche: niche === 'auto' ? query.trim() : niche,
        city: location.trim() || undefined,
      });
      setDorksList(res.dorks || []);
      if (!res.dorks?.length) toast.info('Nenhuma dork gerada para esse termo.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao gerar preview de dorks');
    } finally {
      setDorksLoading(false);
    }
  };

  const handleInspect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectUrl.trim()) {
      toast.error('Informe uma URL para análise.');
      return;
    }
    setInspectLoading(true);
    try {
      const data = await hunterApi.inspectWebsite({
        url: inspectUrl.trim(),
        maxPages: 3,
        checkSubdomains: true,
        lookupCnpj: true,
      });
      setInspectResult(data);
      if (data.cnpj_details) setCnpjResult(data.cnpj_details);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro no Raio-X');
    } finally {
      setInspectLoading(false);
    }
  };

  const handleLookupCnpj = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = cnpjInput.replace(/\D/g, '');
    if (digits.length !== 14) {
      toast.error('Informe um CNPJ válido com 14 dígitos.');
      return;
    }
    setCnpjLoading(true);
    try {
      const data = await hunterApi.lookupCnpj(digits);
      setCnpjResult(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao consultar CNPJ');
    } finally {
      setCnpjLoading(false);
    }
  };

  const handleValidateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) {
      toast.error('Informe um e-mail.');
      return;
    }
    setEmailLoading(true);
    try {
      const data = await hunterApi.validateEmail({
        email: emailInput.trim(),
        checkSmtp: true,
        checkCatchAll: true,
        checkAuthDns: true,
        strict: strictMode,
      });
      setEmailResult(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao validar e-mail');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleValidateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const emails = batchInput
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter((s) => s.includes('@'));
    if (emails.length === 0) {
      toast.error('Cole ao menos um e-mail válido separado por linha ou vírgula.');
      return;
    }
    setBatchLoading(true);
    try {
      const data = await hunterApi.validateEmailsBatch({
        emails: emails.slice(0, 50),
        checkSmtp: true,
        checkCatchAll: true,
        checkAuthDns: true,
        strict: strictMode,
      });
      setBatchResults(data);
      toast.success(`${data.valid}/${data.total} e-mails aprovados.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro na validação em lote');
    } finally {
      setBatchLoading(false);
    }
  };

  const renderTriStateSelect = (label: string, value: TriState, onChange: (v: TriState) => void) => (
    <div className="space-y-1">
      <Label className="text-[11px] text-muted-foreground">{label}</Label>
      <Select value={value} onValueChange={(v) => onChange(v as TriState)}>
        <SelectTrigger className="h-8 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="surface-3">
          <SelectItem value="neutral">Neutro (Qualquer)</SelectItem>
          <SelectItem value="yes">Sim (Obrigatório)</SelectItem>
          <SelectItem value="no">Não (Ausente)</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-foreground">
            {activeCampaign ? `Prospecção · ${activeCampaign.name}` : 'Prospecção & Diagnóstico'}
          </h1>
          <p className="text-xs text-muted-foreground">
            Buscas sem limite artificial, segmentação completa, CNPJ público gratuito e automação via Crons.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              hunterApi.downloadExport('csv', {
                campaign_id: selectedCampaignId || undefined,
                min_rating: minRating || undefined,
                max_rating: maxRating || undefined,
                min_reviews: minReviews || undefined,
                max_reviews: maxReviews || undefined,
                has_phone: hasPhone === 'neutral' ? undefined : hasPhone === 'yes',
                has_whatsapp: hasWhatsapp === 'neutral' ? undefined : hasWhatsapp === 'yes',
                has_email: hasEmail === 'neutral' ? undefined : hasEmail === 'yes',
                has_website: hasWebsite === 'neutral' ? undefined : hasWebsite === 'yes',
                has_social: hasSocial === 'neutral' ? undefined : hasSocial === 'yes',
                has_cnpj: hasCnpj === 'neutral' ? undefined : hasCnpj === 'yes',
              })
            }
            className="h-8 gap-1.5 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            Baixar CSV
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              hunterApi.downloadExport('xlsx', {
                campaign_id: selectedCampaignId || undefined,
                min_rating: minRating || undefined,
                max_rating: maxRating || undefined,
                min_reviews: minReviews || undefined,
                max_reviews: maxReviews || undefined,
                has_phone: hasPhone === 'neutral' ? undefined : hasPhone === 'yes',
                has_whatsapp: hasWhatsapp === 'neutral' ? undefined : hasWhatsapp === 'yes',
                has_email: hasEmail === 'neutral' ? undefined : hasEmail === 'yes',
                has_website: hasWebsite === 'neutral' ? undefined : hasWebsite === 'yes',
                has_social: hasSocial === 'neutral' ? undefined : hasSocial === 'yes',
                has_cnpj: hasCnpj === 'neutral' ? undefined : hasCnpj === 'yes',
              })
            }
            className="h-8 gap-1.5 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            Baixar Excel
          </Button>
        </div>
      </header>

      {exhaustedJob && (
        <div className="surface-2 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 border-amber-500/30">
          <div className="flex items-center gap-2.5 text-xs">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
            <div>
              <strong className="text-foreground">Cidade/Nicho esgotado:</strong>{' '}
              <span className="text-muted-foreground">
                A busca anterior ({exhaustedJob.config?.query} · {exhaustedJob.config?.location || 'geral'}) já extraiu todos os leads disponíveis sem duplicar.
              </span>
            </div>
          </div>
          <Badge variant="outline" className="font-mono text-[10px]">
            city_exhausted
          </Badge>
        </div>
      )}

      <Tabs defaultValue="job" className="space-y-4">
        <TabsList className="surface-inset flex flex-wrap h-auto w-full sm:w-fit gap-1 p-1">
          <TabsTrigger value="job" className="text-xs gap-1.5">
            <Radar className="h-3.5 w-3.5" />
            Busca &amp; Segmentação
          </TabsTrigger>
          <TabsTrigger value="inspect" className="text-xs gap-1.5">
            <Globe className="h-3.5 w-3.5" />
            Raio-X de Site &amp; CNPJ
          </TabsTrigger>
          <TabsTrigger value="email" className="text-xs gap-1.5">
            <MailCheck className="h-3.5 w-3.5" />
            Validador de E-mail
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Split 2 colunas com Filtros Completos + Dorks */}
        <TabsContent value="job">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <form onSubmit={handleStartJob} className="surface-1 rounded-xl p-5 space-y-5 lg:col-span-8">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs">Termo / Nicho (Obrigatório)</Label>
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Ex: Contabilidade, Clínica Odontológica"
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Cidade / Região (Opcional)</Label>
                  <Input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Ex: Campinas, SP"
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs">Preset de Segmento (Opcional)</Label>
                  <Select value={niche} onValueChange={setNiche}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Detecção automática" />
                    </SelectTrigger>
                    <SelectContent className="surface-3">
                      <SelectItem value="auto">Detecção automática</SelectItem>
                      {(presets.data?.niches || []).map((n) => (
                        <SelectItem key={n.id} value={n.id}>
                          {n.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">Requisição Máxima por Lote</Label>
                    <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground cursor-pointer">
                      <Switch checked={unlimitedLeads} onCheckedChange={setUnlimitedLeads} />
                      <span>Sem limite</span>
                    </label>
                  </div>
                  <Input
                    type="number"
                    min={1}
                    max={1000}
                    disabled={unlimitedLeads}
                    value={unlimitedLeads ? '' : maxResults}
                    onChange={(e) => setMaxResults(e.target.value)}
                    placeholder={unlimitedLeads ? 'Até esgotar a cidade/nicho' : '50'}
                    className="h-9 text-xs font-mono tabular-nums"
                  />
                </div>
              </div>

              {/* Filtros Completos de Segmentação */}
              <div className="surface-inset rounded-xl p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>Filtros de Segmentação &amp; Presença Digital</span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={resetFiltersToNeutral}
                    className="h-6 px-2 text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    Resetar (Neutro)
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">Estrelas Mín (0–5)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      min={0}
                      max={5}
                      value={minRating}
                      onChange={(e) => setMinRating(e.target.value)}
                      placeholder="Neutro"
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">Estrelas Máx (0–5)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      min={0}
                      max={5}
                      value={maxRating}
                      onChange={(e) => setMaxRating(e.target.value)}
                      placeholder="Neutro"
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">Avaliações Mín</Label>
                    <Input
                      type="number"
                      min={0}
                      value={minReviews}
                      onChange={(e) => setMinReviews(e.target.value)}
                      placeholder="Neutro"
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">Avaliações Máx</Label>
                    <Input
                      type="number"
                      min={0}
                      value={maxReviews}
                      onChange={(e) => setMaxReviews(e.target.value)}
                      placeholder="Neutro"
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {renderTriStateSelect('Telefone', hasPhone, setHasPhone)}
                  {renderTriStateSelect('WhatsApp', hasWhatsapp, setHasWhatsapp)}
                  {renderTriStateSelect('E-mail', hasEmail, setHasEmail)}
                  {renderTriStateSelect('Site Próprio', hasWebsite, setHasWebsite)}
                  {renderTriStateSelect('Redes Sociais', hasSocial, setHasSocial)}
                  {renderTriStateSelect('CNPJ (API Gratuita)', hasCnpj, setHasCnpj)}
                </div>

                <div className="space-y-1.5 pt-1">
                  <Label className="text-[11px] text-muted-foreground">
                    Exigir Rede Social Específica (opcional — crawler detecta todas automaticamente)
                  </Label>
                  <div className="flex flex-wrap gap-1.5">
                    {SOCIAL_NETWORKS.map((net) => {
                      const active = requiredSocials.includes(net.id);
                      return (
                        <button
                          key={net.id}
                          type="button"
                          onClick={() => toggleSocial(net.id)}
                          className={cn(
                            'px-2.5 py-1 rounded-md text-[11px] border transition-colors cursor-pointer',
                            active
                              ? 'bg-foreground text-background border-foreground'
                              : 'surface-2 text-muted-foreground border-border hover:text-foreground',
                          )}
                        >
                          {net.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="surface-inset flex flex-wrap items-center gap-6 p-3.5 rounded-lg">
                <label className="flex items-center gap-2.5 text-xs cursor-pointer">
                  <Switch checked={enrichWebsites} onCheckedChange={setEnrichWebsites} />
                  <span>Enriquecer site, redes sociais, GTM &amp; CNPJ público</span>
                </label>
                <label className="flex items-center gap-2.5 text-xs cursor-pointer">
                  <Switch checked={validateEmails} onCheckedChange={setValidateEmails} />
                  <span>Validar e-mail (MX + SPF/DMARC + SMTP)</span>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handlePreviewDorks}
                    disabled={dorksLoading}
                    className="h-9 gap-2 text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {dorksLoading ? 'Gerando...' : 'Preview de Dorks'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={cronBusy}
                    onClick={() => handleScheduleCron('collect')}
                    className="h-9 gap-1.5 text-xs"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Cron Coleta
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={cronBusy}
                    onClick={() => handleScheduleCron('enrich_ai')}
                    className="h-9 gap-1.5 text-xs"
                  >
                    <Filter className="h-3.5 w-3.5" />
                    Cron Enriquecimento + IA
                  </Button>
                </div>
                <Button type="submit" size="sm" disabled={createJob.isPending} className="h-9 gap-2 text-xs">
                  <Play className="h-3.5 w-3.5" />
                  {createJob.isPending ? 'Enfileirando...' : 'Iniciar Busca na Fila'}
                </Button>
              </div>
            </form>

            <div className="surface-1 rounded-xl p-5 lg:col-span-4 space-y-3 flex flex-col">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-medium text-foreground">Preview de SERP Dorks</h2>
                  <p className="text-xs text-muted-foreground">Queries geradas para o nicho e cidade</p>
                </div>
                <Badge variant="outline" className="font-mono tabular-nums text-[10px]">
                  {dorksList.length} queries
                </Badge>
              </div>

              {dorksList.length > 0 ? (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {dorksList.map((dork, idx) => (
                    <div key={idx} className="surface-inset rounded-lg px-3 py-2 font-mono text-[11px] text-foreground break-all">
                      {dork}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="surface-inset flex-1 min-h-[180px] rounded-lg flex flex-col items-center justify-center p-4 text-center text-xs text-muted-foreground gap-1.5">
                  <Eye className="h-4 w-4 opacity-60" />
                  <span>Clique em &ldquo;Preview de Dorks&rdquo; para inspecionar as buscas avançadas antes de executar o job.</span>
                </div>
              )}

              <div className="surface-inset rounded-lg p-3 text-[11px] text-muted-foreground leading-relaxed">
                <strong className="text-foreground block mb-0.5">CNPJ Público Gratuito Ativo:</strong>
                Usa BrasilAPI + fallback CNPJ.ws automaticamente sem custo de API paga.
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Tab 2: Raio-X + CNPJ Split */}
        <TabsContent value="inspect" className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-4">
              <form onSubmit={handleInspect} className="surface-1 rounded-xl p-5 flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[220px] space-y-1.5">
                  <Label className="text-xs">URL do Site (Obrigatório)</Label>
                  <Input
                    value={inspectUrl}
                    onChange={(e) => setInspectUrl(e.target.value)}
                    placeholder="https://empresa.com.br"
                    className="h-9 text-xs"
                  />
                </div>
                <Button type="submit" size="sm" disabled={inspectLoading} className="h-9 text-xs">
                  {inspectLoading ? 'Analisando...' : 'Executar Raio-X'}
                </Button>
              </form>

              {inspectResult ? (
                <div className="surface-1 rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-foreground truncate">
                        {inspectResult.page_title || inspectResult.website}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono truncate">{inspectResult.website}</div>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
                      <span className="surface-inset px-2.5 py-1 rounded">
                        SSL: {inspectResult.has_ssl ? 'Ativo' : 'Ausente'}
                      </span>
                      <span className="surface-inset px-2.5 py-1 rounded">
                        Score: {inspectResult.analysis?.lead_score ?? 0}/100
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="surface-inset p-3.5 rounded-lg space-y-2 text-xs">
                      <div className="font-medium text-foreground">Stack &amp; Tracking Audit</div>
                      <div className="flex flex-wrap gap-1.5">
                        {(inspectResult.tech_stack || []).map((t) => (
                          <span key={t} className="surface-2 px-2 py-0.5 rounded text-[11px]">
                            {t}
                          </span>
                        ))}
                      </div>
                      {inspectResult.tracking_audit && (
                        <div className="pt-2 space-y-1 font-mono text-[11px] text-muted-foreground">
                          <div>GTM: {inspectResult.tracking_audit.gtm_ids?.join(', ') || '—'}</div>
                          <div>GA4: {inspectResult.tracking_audit.ga4_ids?.join(', ') || '—'}</div>
                          <div>Ads: {inspectResult.tracking_audit.google_ads_ids?.join(', ') || '—'}</div>
                          <div>Meta Pixel: {inspectResult.tracking_audit.meta_pixel_ids?.join(', ') || '—'}</div>
                          <div>Banner LGPD/CMP: {inspectResult.tracking_audit.has_cmp_consent_banner ? 'Sim' : 'Não'}</div>
                        </div>
                      )}
                    </div>

                    <div className="surface-inset p-3.5 rounded-lg space-y-2 text-xs">
                      <div className="font-medium text-foreground">Contatos, Redes &amp; Oportunidades</div>
                      <div className="space-y-1 font-mono text-[11px] text-muted-foreground">
                        <div>E-mail: {inspectResult.email_found || '—'}</div>
                        <div>WhatsApp: {inspectResult.whatsapp || '—'}</div>
                        <div>CNPJ: {inspectResult.cnpj || '—'}</div>
                        <div>
                          Redes:{' '}
                          {inspectResult.social_links
                            ? Object.keys(inspectResult.social_links)
                                .filter((k) => inspectResult.social_links?.[k])
                                .map((k) => k.replace('_url', ''))
                                .join(', ') || '—'
                            : '—'}
                        </div>
                      </div>
                      <ul className="pt-2 space-y-1 text-[11px] text-foreground/85 list-disc list-inside">
                        {(inspectResult.analysis?.opportunities || []).map((op, i) => (
                          <li key={i}>{op}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="surface-1 rounded-xl p-8 text-center text-xs text-muted-foreground">
                  Informe uma URL acima para auditar stack, GTM, pixels, redes sociais, contatos expostos e oportunidades comerciais.
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-4">
              <form onSubmit={handleLookupCnpj} className="surface-1 rounded-xl p-5 flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[180px] space-y-1.5">
                  <Label className="text-xs">Consulta Cadastral CNPJ (API Pública Gratuita)</Label>
                  <Input
                    value={cnpjInput}
                    onChange={(e) => setCnpjInput(e.target.value)}
                    placeholder="00.000.000/0001-91"
                    className="h-9 text-xs font-mono"
                  />
                </div>
                <Button type="submit" size="sm" variant="secondary" disabled={cnpjLoading} className="h-9 text-xs">
                  {cnpjLoading ? 'Consultando...' : 'Consultar CNPJ'}
                </Button>
              </form>

              {cnpjResult ? (
                <div className="surface-1 rounded-xl p-5 space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-semibold text-foreground">
                      <Building2 className="h-4 w-4" />
                      <span className="truncate">{cnpjResult.nome_fantasia || cnpjResult.razao_social || cnpjResult.cnpj}</span>
                    </div>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {cnpjResult.situacao_cadastral || (cnpjResult.valid ? 'ATIVO' : 'INVÁLIDO')}
                    </Badge>
                  </div>
                  <div className="surface-inset p-3.5 rounded-lg space-y-1.5 font-mono text-[11px] text-muted-foreground">
                    <div>Razão Social: {cnpjResult.razao_social || '—'}</div>
                    <div>CNPJ: {cnpjResult.cnpj || '—'}</div>
                    <div>Porte: {cnpjResult.porte || '—'}</div>
                    <div>CNAE: {cnpjResult.cnae_descricao || cnpjResult.cnae_fiscal || '—'}</div>
                    <div>Município/UF: {cnpjResult.municipio ? `${cnpjResult.municipio}/${cnpjResult.uf}` : '—'}</div>
                  </div>
                  {cnpjResult.socios && cnpjResult.socios.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="font-medium text-foreground">Quadro Societário (QSA)</div>
                      <div className="space-y-1">
                        {cnpjResult.socios.slice(0, 5).map((s, idx) => (
                          <div key={idx} className="surface-inset px-2.5 py-1.5 rounded text-[11px] flex justify-between gap-2">
                            <span className="text-foreground truncate">{s.nome}</span>
                            <span className="text-muted-foreground shrink-0">{s.qualificacao || 'Sócio'}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="surface-1 rounded-xl p-8 text-center text-xs text-muted-foreground">
                  Consulte dados oficiais da Receita via BrasilAPI/CNPJ.ws sem custo algum.
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Tab 3: Validador Unitário + Lote */}
        <TabsContent value="email">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-4">
              <form onSubmit={handleValidateEmail} className="surface-1 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-end gap-3">
                  <div className="flex-1 min-w-[200px] space-y-1.5">
                    <Label className="text-xs">Validação Unitária (MX + SPF/DMARC + SMTP)</Label>
                    <Input
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="contato@empresa.com.br"
                      className="h-9 text-xs"
                    />
                  </div>
                  <Button type="submit" size="sm" disabled={emailLoading} className="h-9 text-xs">
                    {emailLoading ? 'Validando...' : 'Validar Agora'}
                  </Button>
                </div>
                <label className="flex items-center gap-2.5 text-xs cursor-pointer">
                  <Switch checked={strictMode} onCheckedChange={setStrictMode} />
                  <span>Modo estrito (rejeita catch-all e domínios sem SPF/DMARC)</span>
                </label>
              </form>

              {emailResult && (
                <div className="surface-1 rounded-xl p-5 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-mono text-sm font-semibold">
                      {emailResult.valid ? (
                        <CheckCircle2 className="h-4 w-4 text-foreground" />
                      ) : (
                        <XCircle className="h-4 w-4 text-muted-foreground" />
                      )}
                      <span>{emailResult.email}</span>
                    </div>
                    <span className="surface-inset px-2.5 py-1 rounded font-mono tabular-nums">
                      {emailResult.deliverability} · {emailResult.score}/100
                    </span>
                  </div>
                  <div className="text-muted-foreground">{emailResult.reason}</div>
                  <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px] sm:grid-cols-4">
                    <div className="surface-inset p-2 rounded">MX: {emailResult.steps.mx?.valid ? 'OK' : 'Falha'}</div>
                    <div className="surface-inset p-2 rounded">SPF: {emailResult.steps.dns_auth?.has_spf ? 'Sim' : 'Não'}</div>
                    <div className="surface-inset p-2 rounded">DMARC: {emailResult.steps.dns_auth?.has_dmarc ? 'Sim' : 'Não'}</div>
                    <div className="surface-inset p-2 rounded">
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="h-3 w-3" />
                        {emailResult.validation_time_ms}ms
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-6 space-y-4">
              <form onSubmit={handleValidateBatch} className="surface-1 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Validação em Lote (até 50 e-mails)</Label>
                  <span className="text-[11px] text-muted-foreground font-mono">1 por linha ou vírgula</span>
                </div>
                <Textarea
                  value={batchInput}
                  onChange={(e) => setBatchInput(e.target.value)}
                  placeholder={'contato@empresa1.com.br\nvendas@empresa2.com.br'}
                  className="min-h-[110px] font-mono text-xs"
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm" variant="secondary" disabled={batchLoading} className="h-9 text-xs">
                    {batchLoading ? 'Validando lote...' : 'Validar Lote'}
                  </Button>
                </div>
              </form>

              {batchResults && (
                <div className="surface-1 rounded-xl p-5 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-foreground">Resultado do Lote</span>
                    <div className="flex gap-2 font-mono tabular-nums text-[11px]">
                      <Badge variant="default">Válidos: {batchResults.valid}</Badge>
                      <Badge variant="outline">Inválidos: {batchResults.invalid}</Badge>
                    </div>
                  </div>
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {batchResults.results.map((r) => (
                      <div key={r.email} className="surface-inset px-3 py-2 rounded flex items-center justify-between gap-2 font-mono text-[11px]">
                        <span className="truncate text-foreground">{r.email}</span>
                        <span className="shrink-0 text-muted-foreground">
                          {r.deliverability} ({r.score})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Popup Diferenciado: Segmentação Muito Restrita */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {segPopupJob && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: MODAL_EASE }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
                onClick={() => {
                  setDismissedJobIds((prev) => [...prev, segPopupJob.id]);
                  setSegPopupJob(null);
                }}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 10 }}
                  transition={{ duration: 0.2, ease: MODAL_EASE }}
                  className="surface-3 w-full max-w-lg rounded-xl p-5 space-y-4 border-amber-500/30"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                    <div className="flex items-center gap-2.5">
                      <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0" />
                      <div>
                        <h2 className="text-sm font-semibold text-foreground">Segmentação Muito Restrita</h2>
                        <p className="text-[11px] text-muted-foreground">
                          O motor encontrou empresas na cidade, mas os filtros atuais barraram os leads.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDismissedJobIds((prev) => [...prev, segPopupJob.id]);
                        setSegPopupJob(null);
                      }}
                      className="text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="text-muted-foreground">
                      Principais motivos de bloqueio no job <code className="font-mono text-foreground">{segPopupJob.id}</code>:
                    </div>
                    <div className="space-y-1.5">
                      {(segPopupJob.relaxation_suggestions || []).map((s) => (
                        <div key={s.reason} className="surface-inset rounded-lg px-3 py-2 flex justify-between font-mono text-[11px]">
                          <span className="text-foreground">{s.reason}</span>
                          <span className="text-muted-foreground">{s.count} bloqueado(s)</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-border">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setDismissedJobIds((prev) => [...prev, segPopupJob.id]);
                        setSegPopupJob(null);
                      }}
                      className="h-8 text-xs"
                    >
                      Ajustar manualmente
                    </Button>
                    <Button type="button" size="sm" onClick={handleRelaxAndRetry} className="h-8 text-xs">
                      Relaxar filtros (Neutro) e Reexecutar
                    </Button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
