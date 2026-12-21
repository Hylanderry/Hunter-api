import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Bot, Check, Copy, Download, KeyRound, Palette, Plus, Save, Server, Shield, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useGlobalSettings, useHunterHealth, useTokens } from '@/hooks/useHunterData';
import { getApiConfig, hunterApi, saveApiConfig } from '@/lib/hunterApi';
import { useStudioUIStore } from '@/stores/studioStore';

export default function ConfiguracoesPage() {
  const initial = getApiConfig();
  const [baseUrl, setBaseUrl] = useState(initial.baseUrl);
  const [token, setToken] = useState(initial.token);
  const health = useHunterHealth();
  const tokensQuery = useTokens();
  const globalSettings = useGlobalSettings();
  const setThemeModalOpen = useStudioUIStore((s) => s.setThemeModalOpen);

  const [aiProvider, setAiProvider] = useState('none');
  const [aiApiKey, setAiApiKey] = useState('');
  const [aiBaseUrl, setAiBaseUrl] = useState('');
  const [aiModel, setAiModel] = useState('');
  const [globalApiEnabled, setGlobalApiEnabled] = useState(true);
  const [globalMcpEnabled, setGlobalMcpEnabled] = useState(true);
  const [savingGlobal, setSavingGlobal] = useState(false);
  const [testingAi, setTestingAi] = useState(false);
  const [aiTestReply, setAiTestReply] = useState<string | null>(null);
  const [copiedMcp, setCopiedMcp] = useState(false);

  useEffect(() => {
    if (globalSettings.data) {
      setAiProvider(globalSettings.data.ai_provider || 'none');
      setAiBaseUrl(globalSettings.data.ai_base_url || '');
      setAiModel(globalSettings.data.ai_model || '');
      setGlobalApiEnabled(globalSettings.data.api_enabled !== false);
      setGlobalMcpEnabled(globalSettings.data.mcp_enabled !== false);
    }
  }, [globalSettings.data]);

  const handleSaveGlobal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingGlobal(true);
    try {
      await hunterApi.saveGlobalSettings({
        ai_provider: aiProvider,
        ai_api_key: aiApiKey.trim() || undefined,
        ai_base_url: aiBaseUrl.trim(),
        ai_model: aiModel.trim(),
        api_enabled: globalApiEnabled,
        mcp_enabled: globalMcpEnabled,
      });
      setAiApiKey('');
      globalSettings.refetch();
      toast.success('Configurações globais de API & MCP salvas.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao salvar configurações globais');
    } finally {
      setSavingGlobal(false);
    }
  };

  const handleTestAi = async () => {
    setTestingAi(true);
    setAiTestReply(null);
    try {
      const res = await hunterApi.testAiConnection({
        ai_provider: aiProvider,
        ai_api_key: aiApiKey.trim() || undefined,
        ai_base_url: aiBaseUrl.trim() || undefined,
        ai_model: aiModel.trim() || undefined,
      });
      if (res.ok) {
        setAiTestReply(`[${res.provider}/${res.model} · ${res.latency_ms}ms] ${res.text}`);
        toast.success('Conexão com IA validada com sucesso.');
      } else {
        toast.error(res.error || 'Falha ao testar IA');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao testar IA');
    } finally {
      setTestingAi(false);
    }
  };

  const [newTokenName, setNewTokenName] = useState('');
  const [newTokenRole, setNewTokenRole] = useState('operator');
  const [creatingToken, setCreatingToken] = useState(false);
  const [createdTokenSecret, setCreatedTokenSecret] = useState<string | null>(null);
  const [clearingCache, setClearingCache] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveApiConfig(baseUrl, token);
    health.refetch();
    tokensQuery.refetch();
    toast.success('Configurações da API salvas localmente.');
  };

  const handleCreateToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTokenName.trim()) {
      toast.error('Informe um nome para o novo token.');
      return;
    }
    setCreatingToken(true);
    try {
      const permissions =
        newTokenRole === 'admin'
          ? ['scrape:read', 'scrape:write', 'leads:read', 'leads:write', 'tokens:manage']
          : ['scrape:read', 'scrape:write', 'leads:read', 'leads:write'];
      const res = await hunterApi.createToken({
        name: newTokenName.trim(),
        role: newTokenRole,
        permissions,
      });
      setCreatedTokenSecret(res.token.token);
      setNewTokenName('');
      tokensQuery.refetch();
      toast.success('Novo token gerado.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao criar token');
    } finally {
      setCreatingToken(false);
    }
  };

  const handleClearCache = async () => {
    setClearingCache(true);
    try {
      await hunterApi.clearCache();
      toast.success('Cache interno limpo.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao limpar cache');
    } finally {
      setClearingCache(false);
    }
  };

  const handleExport = async (format: 'csv' | 'xlsx' | 'json') => {
    try {
      await hunterApi.downloadExport(format);
      toast.success(`Exportação ${format.toUpperCase()} concluída.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao exportar');
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-foreground">Configurações &amp; Self-Hosted</h1>
          <p className="text-xs text-muted-foreground">
            Conexão local sem login obrigatório, tokens de API, exportação e personalização de tema/ASCII.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={() => setThemeModalOpen(true)} className="h-8 gap-1.5 text-xs">
          <Palette className="h-3.5 w-3.5" />
          Aparência &amp; ASCII
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <form onSubmit={handleSave} className="surface-1 p-5 rounded-xl space-y-4 lg:col-span-7">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <KeyRound className="h-4 w-4" />
            <span>Conexão com o Backend</span>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">URL Base da API (Opcional em localhost)</Label>
            <Input
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="Deixe vazio para usar o proxy local /api"
              className="h-9 text-xs font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Token Bearer (Auto-preenchido em localhost)</Label>
            <Input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="lp_..."
              className="h-9 text-xs font-mono"
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" size="sm" className="h-8 gap-1.5 text-xs">
              <Save className="h-3.5 w-3.5" />
              Salvar Conexão
            </Button>
          </div>
        </form>

        <div className="surface-1 p-5 rounded-xl space-y-4 lg:col-span-5 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Server className="h-4 w-4" />
              <span>Status do Servidor</span>
            </div>

            <div className="space-y-2 text-xs font-mono tabular-nums">
              <div className="surface-inset p-3 rounded-lg">Status: {health.data?.status || 'desconectado'}</div>
              <div className="surface-inset p-3 rounded-lg">Leads armazenados: {health.data?.total_leads ?? '—'}</div>
              <div className="surface-inset p-3 rounded-lg">
                Uptime: {health.data?.uptime ? `${Math.round(health.data.uptime)}s` : '—'}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              <Button variant="outline" size="sm" onClick={() => handleExport('csv')} className="h-7 px-2.5 text-[11px] gap-1">
                <Download className="h-3 w-3" /> CSV
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleExport('xlsx')} className="h-7 px-2.5 text-[11px] gap-1">
                <Download className="h-3 w-3" /> Excel
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleExport('json')} className="h-7 px-2.5 text-[11px] gap-1">
                <Download className="h-3 w-3" /> JSON
              </Button>
            </div>
            <Button
              variant="ghost"
              size="sm"
              disabled={clearingCache}
              onClick={handleClearCache}
              className="h-7 px-2.5 text-[11px] gap-1 text-muted-foreground hover:text-foreground"
            >
              <Trash2 className="h-3 w-3" />
              {clearingCache ? 'Limpando...' : 'Limpar Cache'}
            </Button>
          </div>
        </div>
      </div>

      {/* Configurações Gerais de API & MCP (Todos os Projetos) */}
      <form onSubmit={handleSaveGlobal} className="surface-1 p-5 rounded-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Bot className="h-4 w-4" />
            <span>API &amp; MCP Geral (Todos os Projetos)</span>
          </div>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <span>API REST</span>
              <Switch checked={globalApiEnabled} onCheckedChange={setGlobalApiEnabled} />
            </label>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <span>Servidor MCP</span>
              <Switch checked={globalMcpEnabled} onCheckedChange={setGlobalMcpEnabled} />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label className="text-xs">Provedor de IA Padrão</Label>
            <Select value={aiProvider} onValueChange={setAiProvider}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="surface-3">
                <SelectItem value="none">Nenhum (Motor local)</SelectItem>
                <SelectItem value="groq">Groq (Llama 3.3 / Mixtral)</SelectItem>
                <SelectItem value="openai">OpenAI (GPT)</SelectItem>
                <SelectItem value="anthropic">Anthropic (Claude)</SelectItem>
                <SelectItem value="gemini">Google Gemini</SelectItem>
                <SelectItem value="custom">Gateway Personalizado</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">
              Chave API Global {globalSettings.data?.has_ai_key ? `(${globalSettings.data.ai_api_key_masked})` : ''}
            </Label>
            <Input
              type="password"
              value={aiApiKey}
              onChange={(e) => setAiApiKey(e.target.value)}
              placeholder={globalSettings.data?.has_ai_key ? 'Manter chave atual' : 'sk-... / sk-ant-...'}
              className="h-9 text-xs font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Modelo Padrão</Label>
            <Input
              value={aiModel}
              onChange={(e) => setAiModel(e.target.value)}
              placeholder="gpt-4o-mini / claude-3-5-sonnet..."
              className="h-9 text-xs font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Gateway URL (Opcional)</Label>
            <Input
              value={aiBaseUrl}
              onChange={(e) => setAiBaseUrl(e.target.value)}
              placeholder="https://seu-gateway.com/v1"
              className="h-9 text-xs font-mono"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
          <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
            <span>MCP Endpoint: {globalSettings.data?.mcp_endpoint || 'http://127.0.0.1:3000/mcp'}</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 px-2 text-[11px] gap-1"
              onClick={() => {
                navigator.clipboard?.writeText(
                  JSON.stringify(
                    { mcpServers: { hunter: { url: 'http://127.0.0.1:3000/mcp' } } },
                    null,
                    2,
                  ),
                );
                setCopiedMcp(true);
                setTimeout(() => setCopiedMcp(false), 1800);
                toast.success('Configuração MCP global copiada.');
              }}
            >
              {copiedMcp ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copiedMcp ? 'Copiado' : 'Copiar MCP JSON'}
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={testingAi || aiProvider === 'none'}
              onClick={handleTestAi}
              className="h-8 gap-1.5 text-xs"
            >
              <Bot className="h-3.5 w-3.5" />
              {testingAi ? 'Testando IA...' : 'Testar IA'}
            </Button>
            <Button type="submit" size="sm" disabled={savingGlobal} className="h-8 gap-1.5 text-xs">
              <Save className="h-3.5 w-3.5" />
              {savingGlobal ? 'Salvando...' : 'Salvar Config Global'}
            </Button>
          </div>
        </div>
        {aiTestReply && (
          <div className="surface-inset rounded-lg px-3.5 py-2.5 text-xs font-mono text-foreground">
            {aiTestReply}
          </div>
        )}
      </form>

      {/* Gerenciamento de Tokens */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <form onSubmit={handleCreateToken} className="surface-1 p-5 rounded-xl space-y-4 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Shield className="h-4 w-4" />
            <span>Gerar Novo Token de API</span>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Identificação do Token</Label>
            <Input
              value={newTokenName}
              onChange={(e) => setNewTokenName(e.target.value)}
              placeholder="Ex: Automação n8n / CLI"
              className="h-9 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Perfil de Permissão</Label>
            <Select value={newTokenRole} onValueChange={setNewTokenRole}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="surface-3">
                <SelectItem value="operator">operator (Scraping + Leads)</SelectItem>
                <SelectItem value="admin">admin (Acesso Total)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {createdTokenSecret && (
            <div className="surface-inset p-3 rounded-lg space-y-1.5">
              <div className="text-[11px] font-medium text-foreground">Token gerado (copie agora):</div>
              <div className="flex items-center justify-between gap-2">
                <code className="text-[11px] font-mono break-all text-foreground">{createdTokenSecret}</code>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 shrink-0"
                  onClick={() => {
                    navigator.clipboard?.writeText(createdTokenSecret);
                    toast.success('Token copiado.');
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={creatingToken} className="h-8 gap-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" />
              {creatingToken ? 'Gerando...' : 'Criar Token'}
            </Button>
          </div>
        </form>

        <div className="surface-1 p-5 rounded-xl space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-foreground">Tokens Ativos</h2>
            <Badge variant="outline" className="font-mono text-[10px]">
              {(tokensQuery.data?.tokens || []).length} registrados
            </Badge>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {(tokensQuery.data?.tokens || []).length === 0 ? (
              <div className="surface-inset p-6 rounded-lg text-center text-xs text-muted-foreground">
                Nenhum token listado (ou permissão de leitura indisponível).
              </div>
            ) : (
              (tokensQuery.data?.tokens || []).map((t) => (
                <div key={t.id} className="surface-inset px-3 py-2.5 rounded-lg flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-medium text-foreground truncate">{t.name}</div>
                    <div className="text-[11px] font-mono text-muted-foreground truncate">
                      {t.prefix || t.id} · {t.role}
                    </div>
                  </div>
                  <Badge variant="secondary" className="font-mono text-[10px] shrink-0">
                    {t.active !== false ? 'ativo' : 'revogado'}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
