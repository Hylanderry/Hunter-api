import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  Copy,
  Crosshair,
  Database,
  Globe,
  HelpCircle,
  MailCheck,
  Plus,
  Radar,
  RotateCcw,
  Server,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { HUnitLogo } from '@/components/brand/HUnitLogo';
import { CenteredLoader } from '@/components/common/LoadingSkeleton';
import { ThemeQuickTrigger } from '@/components/theme/ThemeStudioModal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  useCampaigns,
  useCreateCampaignMutation,
  useCreateJobMutation,
  useGmailAccounts,
  usePresets,
} from '@/hooks/useHunterData';
import { cn } from '@/lib/utils';
import { useStudioUIStore } from '@/stores/studioStore';
import type { Campaign } from '@/types/hunter';

const EASE = [0.22, 1, 0.36, 1] as const;
const DRAFT_STORAGE_KEY = 'hunter_campaign_draft_v1';

const STEPS = [
  { n: 1, code: '01', label: 'Identidade', hint: 'Nome, nicho e região' },
  { n: 2, code: '02', label: 'Fontes & Regras', hint: 'Maps, Dorks, SMTP e GTM' },
  { n: 3, code: '03', label: 'APIs Opcionais', hint: 'IA (OpenAI/Claude) e MCP' },
  { n: 4, code: '04', label: 'Confirmar', hint: 'Revisar e abrir campanha' },
] as const;

interface CampaignDraft {
  viewMode: 'selector' | 'wizard';
  step: number;
  name: string;
  query: string;
  location: string;
  niche: string;
  limit: string;
  useMaps: boolean;
  useDorks: boolean;
  enrichWebsites: boolean;
  validateEmails: boolean;
  useOptionalApis: boolean;
  aiProvider: 'none' | 'groq' | 'openai' | 'anthropic' | 'gemini' | 'custom';
  aiApiKey: string;
  aiBaseUrl: string;
  aiModel: string;
  enableOwnApi: boolean;
  enableMcp: boolean;
  gmailAccount: string;
  startJobNow: boolean;
}

function loadDraft(): Partial<CampaignDraft> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<CampaignDraft>) : {};
  } catch {
    return {};
  }
}

export default function InicioPage() {
  const navigate = useNavigate();
  const campaignsQuery = useCampaigns();
  const presets = usePresets();
  const gmailAccounts = useGmailAccounts();
  const createCampaign = useCreateCampaignMutation();
  const createJob = useCreateJobMutation();
  const { setSelectedCampaignId, setThemeModalOpen } = useStudioUIStore();

  const saved = loadDraft();
  const [viewMode, setViewMode] = useState<'selector' | 'wizard'>(saved.viewMode || 'selector');
  const [step, setStep] = useState<number>(saved.step || 1);
  const [stepDir, setStepDir] = useState<1 | -1>(1);
  const [configTab, setConfigTab] = useState<'motor' | 'ia'>('motor');

  const [name, setName] = useState(saved.name || '');
  const [query, setQuery] = useState(saved.query || '');
  const [location, setLocation] = useState(saved.location || '');
  const [niche, setNiche] = useState(saved.niche || 'auto');
  const [limit, setLimit] = useState(saved.limit || '30');
  const [useMaps, setUseMaps] = useState(saved.useMaps ?? true);
  const [useDorks, setUseDorks] = useState(saved.useDorks ?? true);
  const [enrichWebsites, setEnrichWebsites] = useState(saved.enrichWebsites ?? true);
  const [validateEmails, setValidateEmails] = useState(saved.validateEmails ?? true);

  const [useOptionalApis, setUseOptionalApis] = useState(saved.useOptionalApis ?? false);
  const [aiProvider, setAiProvider] = useState<'none' | 'groq' | 'openai' | 'anthropic' | 'gemini' | 'custom'>(
    saved.aiProvider || 'none',
  );
  const [aiApiKey, setAiApiKey] = useState(saved.aiApiKey || '');
  const [aiBaseUrl, setAiBaseUrl] = useState(saved.aiBaseUrl || '');
  const [aiModel, setAiModel] = useState(saved.aiModel || '');
  const [enableOwnApi, setEnableOwnApi] = useState(saved.enableOwnApi ?? true);
  const [enableMcp, setEnableMcp] = useState(saved.enableMcp ?? true);
  const [gmailAccount, setGmailAccount] = useState(saved.gmailAccount || 'auto');
  const [startJobNow, setStartJobNow] = useState(saved.startJobNow ?? true);
  const [copiedMcp, setCopiedMcp] = useState(false);

  useEffect(() => {
    try {
      const payload: CampaignDraft = {
        viewMode,
        step,
        name,
        query,
        location,
        niche,
        limit,
        useMaps,
        useDorks,
        enrichWebsites,
        validateEmails,
        useOptionalApis,
        aiProvider,
        aiApiKey,
        aiBaseUrl,
        aiModel,
        enableOwnApi,
        enableMcp,
        gmailAccount,
        startJobNow,
      };
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [
    viewMode,
    step,
    name,
    query,
    location,
    niche,
    limit,
    useMaps,
    useDorks,
    enrichWebsites,
    validateEmails,
    useOptionalApis,
    aiProvider,
    aiApiKey,
    aiBaseUrl,
    aiModel,
    enableOwnApi,
    enableMcp,
    gmailAccount,
    startJobNow,
  ]);

  const resetWizard = () => {
    setStep(1);
    setName('');
    setQuery('');
    setLocation('');
    setNiche('auto');
    setLimit('30');
    setUseMaps(true);
    setUseDorks(true);
    setEnrichWebsites(true);
    setValidateEmails(true);
    setUseOptionalApis(false);
    setAiProvider('none');
    setAiApiKey('');
    setAiBaseUrl('');
    setAiModel('');
    setEnableOwnApi(true);
    setEnableMcp(true);
    setGmailAccount('auto');
    setStartJobNow(true);
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleSelectCampaign = (campaign: Campaign) => {
    setSelectedCampaignId(campaign.id);
    navigate('/painel');
  };

  const goToStep = (next: number) => {
    const clamped = Math.min(4, Math.max(1, next));
    setStepDir(clamped >= step ? 1 : -1);
    setStep(clamped);
  };

  const handleNextStep = () => {
    if (step === 1 && !name.trim()) {
      toast.error('Informe o nome da campanha antes de avançar.');
      return;
    }
    goToStep(step + 1);
  };

  const handleFinishWizard = async () => {
    if (!name.trim()) {
      toast.error('Informe o nome da campanha.');
      setStep(1);
      return;
    }
    const sources: string[] = [];
    if (useMaps) sources.push('google_maps');
    if (useDorks) sources.push('serp_dorks');
    if (sources.length === 0) sources.push('google_maps');

    const optional_apis: Record<string, string> = {
      api_enabled: enableOwnApi ? 'true' : 'false',
      mcp_enabled: enableMcp ? 'true' : 'false',
    };
    if (useOptionalApis && aiProvider !== 'none') {
      optional_apis.ai_provider = aiProvider;
      if (aiApiKey.trim()) optional_apis.ai_api_key = aiApiKey.trim();
      if (aiBaseUrl.trim()) optional_apis.ai_base_url = aiBaseUrl.trim();
      if (aiModel.trim()) optional_apis.ai_model = aiModel.trim();
    }
    if (gmailAccount !== 'auto') optional_apis.gmail_account = gmailAccount;

    try {
      const res = await createCampaign.mutateAsync({
        name: name.trim(),
        niche: niche === 'auto' ? null : niche,
        query: query.trim() || name.trim(),
        location: location.trim(),
        limit: Math.min(200, Math.max(5, Number(limit) || 30)),
        sources,
        validate_emails: validateEmails,
        enrich_websites: enrichWebsites,
        optional_apis,
      });

      const created = res.campaign;
      setSelectedCampaignId(created.id);

      if (startJobNow) {
        await createJob.mutateAsync({
          campaignId: created.id,
          query: created.query || created.name,
          location: created.location || '',
          niche: created.niche,
          maxResults: created.limit || 30,
          sources: created.sources,
          enrichWebsites,
          validateEmails,
        });
      }

      resetWizard();
      setViewMode('selector');
      toast.success(
        startJobNow
          ? `Campanha "${created.name}" criada e coleta iniciada na fila.`
          : `Campanha "${created.name}" criada com sucesso.`,
      );
      navigate('/painel');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao criar campanha');
    }
  };

  if (campaignsQuery.isLoading && !campaignsQuery.data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <CenteredLoader message="Carregando campanhas..." />
      </div>
    );
  }

  const campaigns = campaignsQuery.data?.campaigns || [];
  const accounts = gmailAccounts.data?.accounts || [];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar Standalone (sem sidebar, igual seleção de canais) */}
      <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center justify-between border-b border-border bg-background/70 px-4 backdrop-blur-xl sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setViewMode('selector')}
            className="flex items-center focus:outline-none cursor-pointer"
          >
            <HUnitLogo />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/ajuda"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-secondary/60 px-2.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Ajuda</span>
          </Link>
          <ThemeQuickTrigger onClick={() => setThemeModalOpen(true)} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1040px] flex-1 px-4 py-8 sm:px-6">
        <AnimatePresence mode="wait">
          {viewMode === 'selector' ? (
            <motion.div
              key="selector"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: EASE }}
              className="space-y-6"
            >
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
                <div>
                  <h1 className="text-xl font-semibold tracking-tight text-foreground">Selecionar Campanha</h1>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Cada campanha funciona como um workspace isolado com sua própria fila, leads e relatórios.
                  </p>
                </div>
                <Button size="sm" onClick={() => setViewMode('wizard')} className="h-8 gap-1.5 text-xs">
                  <Plus className="h-3.5 w-3.5" />
                  Nova campanha
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {campaigns.map((camp) => (
                  <button
                    key={camp.id}
                    type="button"
                    onClick={() => handleSelectCampaign(camp)}
                    className="surface-2 group aspect-[5/4] p-5 text-left flex flex-col justify-between hover:border-foreground/30 transition-all cursor-pointer rounded-xl"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-secondary font-mono text-sm font-semibold text-foreground shadow-[var(--shadow-inset)]">
                            {camp.name.slice(0, 1).toUpperCase()}
                          </span>
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-[15px] font-semibold tracking-tight text-foreground truncate">
                              {camp.name}
                            </p>
                            <p className="font-mono text-[11px] text-muted-foreground truncate">
                              {camp.query}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {camp.location && (
                          <Badge variant="outline" className="text-[10px] font-mono">
                            {camp.location}
                          </Badge>
                        )}
                        {camp.niche && (
                          <Badge variant="secondary" className="text-[10px] font-mono">
                            {camp.niche}
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-border pt-3 text-[11px] text-muted-foreground">
                      <span className="font-mono tabular-nums">
                        {camp.leads_count ?? 0} lead(s) · {(camp.sources || []).join(' + ')}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground" />
                    </div>
                  </button>
                ))}

                {/* Card quadrado integrado para criar nova campanha */}
                <button
                  type="button"
                  onClick={() => setViewMode('wizard')}
                  className="surface-2 aspect-[5/4] p-5 flex flex-col items-center justify-center gap-2.5 border-dashed text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors cursor-pointer rounded-xl"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-secondary/60">
                    <Plus className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-medium">Nova campanha</span>
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="wizard"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: EASE }}
              className="space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                <div className="space-y-0.5">
                  <h1 className="text-lg font-semibold">Nova campanha</h1>
                  <p className="text-xs text-muted-foreground">
                    {STEPS[step - 1].code} / 0{STEPS.length} — {STEPS[step - 1].label} · Rascunho salvo automaticamente
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetWizard();
                      toast.success('Rascunho limpo.');
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-secondary/50 px-3 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Limpar
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('selector')}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-secondary/70 px-3 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Voltar
                  </button>
                </div>
              </div>

              {/* Split Layout Glassmorphism: Esquerda (Stepper + Preview) | Direita (Etapa ativa) */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
                <aside className="lg:col-span-4 space-y-4">
                  <div className="surface-1 rounded-xl p-3 space-y-1">
                    {STEPS.map((s) => {
                      const active = step === s.n;
                      const done = step > s.n;
                      return (
                        <button
                          key={s.n}
                          type="button"
                          onClick={() => goToStep(s.n)}
                          className={cn(
                            'w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer',
                            active ? 'surface-2 text-foreground' : 'text-muted-foreground hover:text-foreground',
                          )}
                        >
                          <span
                            className={cn(
                              'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded font-mono text-[11px] font-semibold border',
                              active || done
                                ? 'border-foreground bg-foreground text-background'
                                : 'border-border bg-secondary/50 text-muted-foreground',
                            )}
                          >
                            {done ? <Check className="h-3.5 w-3.5" /> : s.code}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-medium truncate">{s.label}</div>
                            <div className="text-[11px] text-muted-foreground truncate">{s.hint}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Preview ao vivo da Campanha */}
                  <div className="surface-1 rounded-xl p-4 space-y-3">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                      Preview da Operação
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-secondary font-mono text-sm font-semibold">
                        {(name || 'H').slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-foreground truncate">
                          {name.trim() || 'Nova Campanha'}
                        </div>
                        <div className="text-[11px] font-mono text-muted-foreground truncate">
                          {query.trim() || 'Termo não definido'} {location ? `· ${location}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <Badge variant="outline" className="text-[10px] font-mono">
                        {limit} leads
                      </Badge>
                      <Badge variant="secondary" className="text-[10px] font-mono">
                        {useOptionalApis ? 'Com APIs extras' : 'Motor local padrão'}
                      </Badge>
                    </div>
                  </div>
                </aside>

                <section className="lg:col-span-8 surface-1 rounded-xl p-6 space-y-6 overflow-hidden">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={step}
                      initial={{ opacity: 0, x: stepDir * 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: stepDir * -16 }}
                      transition={{ duration: 0.22, ease: EASE }}
                    >
                  {step === 1 && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-base font-semibold text-foreground">01. Identidade da Campanha</h2>
                        <p className="text-xs text-muted-foreground">
                          Defina o nome do workspace e o alvo principal de prospecção.
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs">Nome da Campanha (Obrigatório)</Label>
                        <Input
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Ex: Clínicas de Estética Curitiba"
                          className="h-9 text-xs"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Termo / Nicho de Busca</Label>
                          <Input
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Ex: Clínica de Estética"
                            className="h-9 text-xs"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Cidade / Região Alvo</Label>
                          <Input
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            placeholder="Ex: Curitiba, PR"
                            className="h-9 text-xs"
                          />
                        </div>
                      </div>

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
                    </div>
                  )}

                  {step === 2 && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-base font-semibold text-foreground">02. Fontes &amp; Regras de Coleta</h2>
                        <p className="text-xs text-muted-foreground">
                          Escolha os motores de descoberta, enriquecimento e validação SMTP.
                        </p>
                      </div>

                      <div className="space-y-1.5 max-w-xs">
                        <Label className="text-xs">Volume inicial de leads (5–200)</Label>
                        <Input
                          type="number"
                          min={5}
                          max={200}
                          value={limit}
                          onChange={(e) => setLimit(e.target.value)}
                          className="h-9 text-xs font-mono tabular-nums"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="surface-inset rounded-lg p-3.5 flex items-center justify-between gap-3 cursor-pointer">
                          <div className="flex items-center gap-2.5 text-xs">
                            <Radar className="h-4 w-4 text-muted-foreground" />
                            <span>Google Maps Discovery</span>
                          </div>
                          <Switch checked={useMaps} onCheckedChange={setUseMaps} />
                        </label>
                        <label className="surface-inset rounded-lg p-3.5 flex items-center justify-between gap-3 cursor-pointer">
                          <div className="flex items-center gap-2.5 text-xs">
                            <Crosshair className="h-4 w-4 text-muted-foreground" />
                            <span>SERP Dorks Avançados</span>
                          </div>
                          <Switch checked={useDorks} onCheckedChange={setUseDorks} />
                        </label>
                        <label className="surface-inset rounded-lg p-3.5 flex items-center justify-between gap-3 cursor-pointer">
                          <div className="flex items-center gap-2.5 text-xs">
                            <Globe className="h-4 w-4 text-muted-foreground" />
                            <span>Enriquecer Site, GTM &amp; CNPJ</span>
                          </div>
                          <Switch checked={enrichWebsites} onCheckedChange={setEnrichWebsites} />
                        </label>
                        <label className="surface-inset rounded-lg p-3.5 flex items-center justify-between gap-3 cursor-pointer">
                          <div className="flex items-center gap-2.5 text-xs">
                            <MailCheck className="h-4 w-4 text-muted-foreground" />
                            <span>Validar E-mail (MX + SPF + SMTP)</span>
                          </div>
                          <Switch checked={validateEmails} onCheckedChange={setValidateEmails} />
                        </label>
                      </div>
                    </div>
                  )}

                  {step === 3 && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-base font-semibold text-foreground">03. Motor &amp; IA Opcional</h2>
                        <p className="text-xs text-muted-foreground">
                          Configure em abas separadas o motor nativo (API + MCP) e, opcionalmente, um provedor de IA para copy e qualificação.
                        </p>
                      </div>

                      <Tabs value={configTab} onValueChange={(v) => setConfigTab(v as 'motor' | 'ia')} className="space-y-4">
                        <TabsList className="surface-inset grid w-full grid-cols-2 p-1 h-auto">
                          <TabsTrigger value="motor" className="text-xs gap-1.5 py-1.5">
                            <Server className="h-3.5 w-3.5" />
                            Motor Hunter &amp; MCP
                          </TabsTrigger>
                          <TabsTrigger value="ia" className="text-xs gap-1.5 py-1.5">
                            <Bot className="h-3.5 w-3.5" />
                            IA Externa (Opcional)
                          </TabsTrigger>
                        </TabsList>

                        <TabsContent value="motor" className="space-y-4 mt-0">
                      <div className="surface-inset rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <Server className="h-4 w-4 text-foreground shrink-0" />
                            <div>
                              <div className="text-xs font-medium text-foreground">API Própria &amp; Servidor MCP Hunter</div>
                              <div className="text-[11px] font-mono text-muted-foreground">
                                REST: /api/* · MCP: POST http://127.0.0.1:3000/mcp
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                              <span>API</span>
                              <Switch checked={enableOwnApi} onCheckedChange={setEnableOwnApi} />
                            </label>
                            <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                              <span>MCP</span>
                              <Switch checked={enableMcp} onCheckedChange={setEnableMcp} />
                            </label>
                          </div>
                        </div>

                        {enableMcp && (
                          <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                            <span className="text-[11px] text-muted-foreground">
                              Conecte agentes externos (Claude, Cursor, n8n) direto ao seu servidor MCP local.
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-7 px-2.5 text-[11px] shrink-0 gap-1"
                              onClick={() => {
                                navigator.clipboard?.writeText(
                                  JSON.stringify(
                                    {
                                      mcpServers: {
                                        'hunter-b2b': {
                                          url: 'http://127.0.0.1:3000/mcp',
                                        },
                                      },
                                    },
                                    null,
                                    2,
                                  ),
                                );
                                setCopiedMcp(true);
                                setTimeout(() => setCopiedMcp(false), 1800);
                                toast.success('Configuração MCP copiada.');
                              }}
                            >
                              {copiedMcp ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                              {copiedMcp ? 'Copiado' : 'Copiar MCP JSON'}
                            </Button>
                          </div>
                        )}
                      </div>

                      <div className="surface-inset rounded-lg p-3.5 text-xs text-muted-foreground leading-relaxed">
                        <strong className="text-foreground block mb-1">O que o Motor Nativo já faz sem IA:</strong>
                        Scraping (Google Maps + SERP Dorks), Deep Crawl do site, detecção de GTM/GA4/Pixels/CMS, consulta CNPJ + sócios (QSA) e validação SMTP + SPF/DMARC.
                      </div>
                        </TabsContent>

                        <TabsContent value="ia" className="space-y-4 mt-0">
                      <div className="surface-inset rounded-lg p-3.5 text-xs text-muted-foreground leading-relaxed">
                        <strong className="text-foreground block mb-1">Para quê a IA Opcional serve nesta campanha?</strong>
                        A API já coleta e enriquece os dados. A IA atua na etapa comercial: <strong className="text-foreground">1)</strong> traduz o Raio-X em diagnóstico de dor, <strong className="text-foreground">2)</strong> escreve e-mails 1-a-1 únicos sem cara de spam e <strong className="text-foreground">3)</strong> classifica respostas recebidas no Gmail.
                      </div>

                      <div className="surface-inset rounded-lg p-4 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <Bot className="h-4 w-4 text-foreground shrink-0" />
                          <div>
                            <div className="text-xs font-medium text-foreground">Incluir API de IA externa (Opcional)</div>
                            <div className="text-[11px] text-muted-foreground">
                              OpenAI, Claude, Gemini ou Gateway personalizado para copy e qualificação.
                            </div>
                          </div>
                        </div>
                        <Switch checked={useOptionalApis} onCheckedChange={setUseOptionalApis} />
                      </div>

                      {useOptionalApis && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <Label className="text-xs">Provedor de IA</Label>
                            <Select
                              value={aiProvider}
                              onValueChange={(v) =>
                                setAiProvider(v as 'none' | 'groq' | 'openai' | 'anthropic' | 'gemini' | 'custom')
                              }
                            >
                              <SelectTrigger className="h-9 text-xs">
                                <SelectValue placeholder="Selecione o provedor" />
                              </SelectTrigger>
                              <SelectContent className="surface-3">
                                <SelectItem value="none">Nenhum (Motor local)</SelectItem>
                                <SelectItem value="groq">Groq (Llama 3.3 / Mixtral)</SelectItem>
                                <SelectItem value="openai">OpenAI (GPT)</SelectItem>
                                <SelectItem value="anthropic">Anthropic (Claude)</SelectItem>
                                <SelectItem value="gemini">Google Gemini</SelectItem>
                                <SelectItem value="custom">Gateway Personalizado (OpenAI-Compatible)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs">API Key</Label>
                            <Input
                              type="password"
                              value={aiApiKey}
                              onChange={(e) => setAiApiKey(e.target.value)}
                              placeholder="sk-... / sk-ant-... / AIza..."
                              className="h-9 text-xs font-mono"
                            />
                          </div>
                          {aiProvider === 'custom' && (
                            <div className="space-y-1.5 sm:col-span-2">
                              <Label className="text-xs">URL Base do Gateway Personalizado</Label>
                              <Input
                                value={aiBaseUrl}
                                onChange={(e) => setAiBaseUrl(e.target.value)}
                                placeholder="https://seu-gateway.com/v1"
                                className="h-9 text-xs font-mono"
                              />
                            </div>
                          )}
                          <div className="space-y-1.5">
                            <Label className="text-xs">Modelo (Opcional)</Label>
                            <Input
                              value={aiModel}
                              onChange={(e) => setAiModel(e.target.value)}
                              placeholder="gpt-4o-mini / claude-3-5-sonnet..."
                              className="h-9 text-xs font-mono"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs">Conta Gmail Preferencial (Opcional)</Label>
                            <Select value={gmailAccount} onValueChange={setGmailAccount}>
                              <SelectTrigger className="h-9 text-xs">
                                <SelectValue placeholder="Rotação automática" />
                              </SelectTrigger>
                              <SelectContent className="surface-3">
                                <SelectItem value="auto">Rotação automática</SelectItem>
                                {accounts.map((acc) => (
                                  <SelectItem key={acc.email} value={acc.email}>
                                    {acc.email}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      )}
                        </TabsContent>
                      </Tabs>
                    </div>
                  )}

                  {step === 4 && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-base font-semibold text-foreground">04. Confirmar &amp; Abrir Campanha</h2>
                        <p className="text-xs text-muted-foreground">
                          Revise os parâmetros antes de entrar no workspace isolado da campanha.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="surface-inset rounded-lg p-3 space-y-1">
                          <div className="text-[11px] text-muted-foreground">Campanha</div>
                          <div className="font-semibold text-foreground">{name || '—'}</div>
                        </div>
                        <div className="surface-inset rounded-lg p-3 space-y-1">
                          <div className="text-[11px] text-muted-foreground">Alvo &amp; Região</div>
                          <div className="font-mono text-foreground">
                            {query || name || '—'} {location ? `· ${location}` : ''}
                          </div>
                        </div>
                        <div className="surface-inset rounded-lg p-3 space-y-1">
                          <div className="text-[11px] text-muted-foreground">Fontes &amp; Limite</div>
                          <div className="font-mono text-foreground">
                            {[useMaps && 'Maps', useDorks && 'Dorks'].filter(Boolean).join(' + ')} · {limit} leads
                          </div>
                        </div>
                        <div className="surface-inset rounded-lg p-3 space-y-1">
                          <div className="text-[11px] text-muted-foreground">APIs Opcionais</div>
                          <div className="font-mono text-foreground">
                            {useOptionalApis ? 'Chaves customizadas ativadas' : 'Motor local padrão (0 chaves)'}
                          </div>
                        </div>
                      </div>

                      <label className="surface-inset rounded-lg p-3.5 flex items-center justify-between gap-3 cursor-pointer">
                        <div className="flex items-center gap-2.5 text-xs">
                          <Database className="h-4 w-4 text-foreground" />
                          <span>Já iniciar a primeira coleta na fila ao criar esta campanha</span>
                        </div>
                        <Switch checked={startJobNow} onCheckedChange={setStartJobNow} />
                      </label>
                    </div>
                  )}

                    </motion.div>
                  </AnimatePresence>

                  <div className="flex items-center justify-between border-t border-border pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => (step === 1 ? setViewMode('selector') : goToStep(step - 1))}
                      className="h-8 gap-1.5 text-xs"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      {step === 1 ? 'Cancelar' : 'Anterior'}
                    </Button>

                    {step < 4 ? (
                      <Button type="button" size="sm" onClick={handleNextStep} className="h-8 gap-1.5 text-xs">
                        Próximo
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        disabled={createCampaign.isPending || createJob.isPending}
                        onClick={handleFinishWizard}
                        className="h-8 gap-1.5 text-xs"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {createCampaign.isPending || createJob.isPending
                          ? 'Criando...'
                          : 'Criar e Abrir Campanha'}
                      </Button>
                    )}
                  </div>
                </section>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
