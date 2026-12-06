import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Key,
  PlugsConnected,
  CheckCircle,
  WarningCircle,
  Trash,
  Plus,
  Broom,
  ClockCountdown,
} from '@phosphor-icons/react'
import { hunterApi, queryKeys, getApiConfig, saveApiConfig } from '@/lib/api'
import { PageHeader } from '@/components/ui/page-header'
import { cn, formatDateTime } from '@/lib/utils'
import { toast } from '@/hooks/use-toast'

export default function SettingsPage() {
  const queryClient = useQueryClient()
  const initialCfg = getApiConfig()

  const [activeTab, setActiveTab] = useState<'connection' | 'tokens' | 'maintenance'>('connection')
  const [apiUrl, setApiUrl] = useState(initialCfg.baseUrl)
  const [apiToken, setApiToken] = useState(initialCfg.token)

  // Token creation form
  const [tokenName, setTokenName] = useState('')
  const [tokenRole, setTokenRole] = useState<'agent' | 'admin' | 'viewer'>('agent')
  const [createdToken, setCreatedToken] = useState<string | null>(null)

  const { data: health, isError: healthError, refetch: refetchHealth, isFetching: checkingHealth } = useQuery({
    queryKey: queryKeys.health,
    queryFn: hunterApi.getHealth,
  })

  const { data: tokensData, isError: tokensError } = useQuery({
    queryKey: queryKeys.tokens,
    queryFn: hunterApi.getTokens,
    enabled: activeTab === 'tokens',
  })

  const createTokenMutation = useMutation({
    mutationFn: () => hunterApi.createToken(tokenName.trim(), tokenRole),
    onSuccess: (res) => {
      setCreatedToken(res.token)
      setTokenName('')
      queryClient.invalidateQueries({ queryKey: queryKeys.tokens })
      toast.success('Token criado! Copie o valor exibido.')
    },
    onError: (err: Error) => toast.error('Erro ao criar token (requer role admin)', err.message),
  })

  const deactivateTokenMutation = useMutation({
    mutationFn: hunterApi.deactivateToken,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.tokens })
      toast.success('Token desativado')
    },
    onError: (err: Error) => toast.error('Erro ao desativar token', err.message),
  })

  const clearCacheMutation = useMutation({
    mutationFn: hunterApi.clearCache,
    onSuccess: () => toast.success('Cache em memória da API limpo!'),
    onError: (err: Error) => toast.error('Falha ao limpar cache', err.message),
  })

  const cleanupBrowserMutation = useMutation({
    mutationFn: hunterApi.cleanupBrowser,
    onSuccess: () => toast.success('Browser headless fechado com segurança!'),
    onError: (err: Error) => toast.error('Falha ao fechar browser', err.message),
  })

  function handleSaveConnection(e: React.FormEvent) {
    e.preventDefault()
    saveApiConfig(apiUrl, apiToken)
    queryClient.invalidateQueries()
    refetchHealth()
    toast.success('Configurações salvas localmente!')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Sistema & Conexão"
        title="Configurações da Hunter API"
        description="Conecte este painel ao seu backend local ou VPS, gerencie Bearer Tokens e execute manutenção."
      />

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border/40 pb-2 overflow-x-auto">
        {[
          { id: 'connection', label: 'Conexão API / VPS', icon: PlugsConnected },
          { id: 'tokens', label: 'Bearer Tokens', icon: Key },
          { id: 'maintenance', label: 'Cache & Browser', icon: Broom },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors shrink-0',
              activeTab === tab.id ? 'bg-primary/15 text-primary border border-primary/20' : 'text-text-muted hover:text-text'
            )}
          >
            <tab.icon size={16} />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {activeTab === 'connection' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleSaveConnection} className="glass-panel p-6 space-y-4">
            <h2 className="text-base font-bold text-text border-b border-border/40 pb-2">Endpoint & Autenticação</h2>
            <div className="field">
              <label className="label">URL da Hunter API (deixe vazio para proxy local /api)</label>
              <input
                type="text"
                value={apiUrl}
                onChange={e => setApiUrl(e.target.value)}
                placeholder="Ex: https://api.seudominio.com.br (ou vazio no dev local)"
                className="input text-xs font-mono"
              />
            </div>

            <div className="field">
              <label className="label">Bearer Token (de data/api_tokens.json)</label>
              <input
                type="password"
                value={apiToken}
                onChange={e => setApiToken(e.target.value)}
                placeholder="lp_..."
                className="input text-xs font-mono"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button type="submit" className="btn btn-primary btn-md">
                Salvar e Testar Conexão
              </button>
            </div>
          </form>

          <div className="glass-panel p-6 space-y-4">
            <h2 className="text-base font-bold text-text border-b border-border/40 pb-2">Status do Backend</h2>
            {checkingHealth ? (
              <p className="text-xs text-text-muted">Verificando /health...</p>
            ) : healthError || !health ? (
              <div className="p-4 rounded-xl bg-danger/10 border border-danger/25 text-danger text-xs flex items-center gap-2">
                <WarningCircle size={18} />
                <span>API inacessível. Confirme se `npm start` está rodando na porta 3000 ou na VPS.</span>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="flex items-center gap-2 text-success font-bold">
                  <CheckCircle size={18} weight="fill" />
                  <span>Conectado — Versão {health.version}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-surface border border-border/50">
                    <span className="text-text-muted">Leads no Banco</span>
                    <p className="text-lg font-bold text-text">{health.leads_in_db}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-surface border border-border/50">
                    <span className="text-text-muted">Uptime</span>
                    <p className="text-lg font-bold text-text">{health.uptime}s</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'tokens' && (
        <div className="space-y-6">
          <div className="glass-panel p-6 space-y-4">
            <h2 className="text-base font-bold text-text">Gerar Novo Token de API</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div className="field">
                <label className="label">Nome do Agente / Cliente</label>
                <input
                  type="text"
                  value={tokenName}
                  onChange={e => setTokenName(e.target.value)}
                  placeholder="Ex: Painel Frontend, n8n, Cliente A"
                  className="input text-xs"
                />
              </div>
              <div className="field">
                <label className="label">Permissão (Role)</label>
                <select
                  value={tokenRole}
                  onChange={e => setTokenRole(e.target.value as 'agent' | 'admin' | 'viewer')}
                  className="input text-xs"
                >
                  <option value="agent">Agent (read, write, export)</option>
                  <option value="admin">Admin (full + config)</option>
                  <option value="viewer">Viewer (read only)</option>
                </select>
              </div>
              <button
                type="button"
                disabled={createTokenMutation.isPending || !tokenName.trim()}
                onClick={() => createTokenMutation.mutate()}
                className="btn btn-primary btn-md gap-2"
              >
                <Plus size={16} /> Criar Token
              </button>
            </div>

            {createdToken && (
              <div className="p-3 rounded-lg bg-success/15 border border-success/30 text-xs space-y-1">
                <p className="font-bold text-success">Novo Token Gerado (copie agora):</p>
                <p className="font-mono break-all select-all text-text">{createdToken}</p>
              </div>
            )}
          </div>

          <div className="glass-panel p-6 space-y-3">
            <h2 className="text-base font-bold text-text">Tokens Cadastrados</h2>
            {tokensError ? (
              <p className="text-xs text-warning">
                Informe um token com permissão <strong>admin</strong> na aba Conexão para listar e gerenciar tokens.
              </p>
            ) : (
              <div className="divide-y divide-border/30 text-xs">
                {(tokensData?.tokens ?? []).map(t => (
                  <div key={t.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-text">{t.name} <span className="badge badge-default ml-1">{t.role}</span></p>
                      <p className="text-[11px] font-mono text-text-muted">{t.token} • {formatDateTime(t.created_at)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={cn('badge', t.active ? 'badge-success' : 'badge-danger')}>
                        {t.active ? 'Ativo' : 'Inativo'}
                      </span>
                      {t.active && (
                        <button
                          type="button"
                          onClick={() => deactivateTokenMutation.mutate(t.id)}
                          className="btn btn-ghost btn-sm text-danger p-1"
                          title="Desativar token"
                        >
                          <Trash size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'maintenance' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-panel p-6 space-y-3">
            <h2 className="text-base font-bold text-text">Cache & Browser Headless</h2>
            <p className="text-xs text-text-muted">
              Libere memória na VPS fechando instâncias ociosas do Puppeteer ou limpando o cache TTL da API.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                disabled={clearCacheMutation.isPending}
                onClick={() => clearCacheMutation.mutate()}
                className="btn btn-secondary btn-md"
              >
                Limpar Cache da API
              </button>
              <button
                type="button"
                disabled={cleanupBrowserMutation.isPending}
                onClick={() => cleanupBrowserMutation.mutate()}
                className="btn btn-secondary btn-md"
              >
                Encerrar Browser Headless
              </button>
            </div>
          </div>

          <div className="glass-panel p-6 space-y-3 opacity-80">
            <div className="flex items-center gap-2 text-warning font-bold text-xs uppercase">
              <ClockCountdown size={16} /> Em breve
            </div>
            <h2 className="text-base font-bold text-text">Webhooks, Proxies & Multi-Tenant SaaS</h2>
            <p className="text-xs text-text-muted">
              Configuração visual de rotação de proxies residenciais por país e planos/quotas por cliente será acoplada na etapa Docker/VPS.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
