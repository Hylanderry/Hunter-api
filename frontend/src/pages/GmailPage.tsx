import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CheckCircle2, Copy, ExternalLink, Inbox, Mail, Plus, RefreshCw, Send, Trash2 } from 'lucide-react';
import { PageSkeleton } from '@/components/common/LoadingSkeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useGmailAccounts, useGmailConfig, useGmailInbox, useOutreachQueue } from '@/hooks/useHunterData';
import { hunterApi } from '@/lib/hunterApi';

export default function GmailPage() {
  const [searchParams] = useSearchParams();
  const configQuery = useGmailConfig();
  const accountsQuery = useGmailAccounts();
  const queueQuery = useOutreachQueue();
  const inboxQuery = useGmailInbox();

  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [dailyLimit, setDailyLimit] = useState('15');
  const [savingCfg, setSavingCfg] = useState(false);
  const [sendingBatch, setSendingBatch] = useState(false);
  const [batchCount, setBatchCount] = useState('5');

  useEffect(() => {
    const connected = searchParams.get('connected');
    const err = searchParams.get('error');
    if (connected) toast.success(`Conta ${connected} conectada via OAuth2!`);
    if (err) toast.error(`Erro OAuth2: ${err}`);
  }, [searchParams]);

  useEffect(() => {
    if (configQuery.data) {
      setClientId(configQuery.data.client_id || '');
      setDailyLimit(String(configQuery.data.daily_limit_per_account || 15));
    }
  }, [configQuery.data]);

  if (configQuery.isLoading && !configQuery.data) {
    return <PageSkeleton variant="split" />;
  }

  const cfg = configQuery.data;
  const accounts = accountsQuery.data?.accounts || [];
  const queue = queueQuery.data;
  const messages = inboxQuery.data?.messages || [];

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId.trim()) {
      toast.error('Informe o Client ID do Google Cloud Console.');
      return;
    }
    setSavingCfg(true);
    try {
      await hunterApi.saveGmailConfig({
        client_id: clientId.trim(),
        client_secret: clientSecret.trim() || undefined,
        daily_limit_per_account: Number(dailyLimit) || 15,
      });
      setClientSecret('');
      configQuery.refetch();
      toast.success('Credenciais OAuth2 salvas.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao salvar configuração');
    } finally {
      setSavingCfg(false);
    }
  };

  const handleConnectAccount = async () => {
    try {
      const { url } = await hunterApi.getGmailOAuthUrl();
      window.location.href = url;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Configure Client ID e Secret primeiro.');
    }
  };

  const handleRemoveAccount = async (email: string) => {
    try {
      await hunterApi.removeGmailAccount(email);
      accountsQuery.refetch();
      toast.success(`Conta ${email} removida.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao remover conta');
    }
  };

  const handleSendBatch = async () => {
    setSendingBatch(true);
    try {
      const res = await hunterApi.sendGmailBatch(Number(batchCount) || 1);
      toast.success(`${res.sent_count} e-mail(s) enviados.`);
      queueQuery.refetch();
      accountsQuery.refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao disparar lote');
    } finally {
      setSendingBatch(false);
    }
  };

  const copyRedirect = () => {
    navigator.clipboard.writeText(cfg?.redirect_uri || 'http://127.0.0.1:3000/api/gmail/oauth/callback');
    toast.success('URI de callback copiada.');
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-foreground">Gmail API · Multi-Contas & Envios</h1>
          <p className="text-xs text-muted-foreground">
            Conecte múltiplas contas Google via OAuth2, controle cotas diárias e dispare a fila de outreach.
          </p>
        </div>

        <Link
          to="/ajuda"
          className="inline-flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 hover:underline"
        >
          Guia: Como configurar OAuth2 no Google Cloud
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </header>

      {/* Credenciais OAuth2 + Contas Conectadas */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <form onSubmit={handleSaveConfig} className="surface-1 p-5 space-y-4 lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-foreground">Credenciais Google OAuth2</span>
            <span className="surface-inset px-2 py-0.5 text-[10px] font-mono">
              {cfg?.configured ? 'Configurado' : 'Pendente'}
            </span>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Client ID (Obrigatório)</Label>
            <Input
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              placeholder="123456789-xxxx.apps.googleusercontent.com"
              className="h-8 text-xs font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">
              Client Secret {cfg?.client_secret_masked ? `(Atual: ${cfg.client_secret_masked})` : '(Obrigatório)'}
            </Label>
            <Input
              type="password"
              value={clientSecret}
              onChange={(e) => setClientSecret(e.target.value)}
              placeholder="GOCSPX-..."
              className="h-8 text-xs font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">URI de Redirecionamento Autorizado</Label>
            <div className="flex gap-2">
              <Input
                readOnly
                value={cfg?.redirect_uri || 'http://127.0.0.1:3000/api/gmail/oauth/callback'}
                className="h-8 text-[11px] font-mono"
              />
              <Button type="button" variant="outline" size="sm" onClick={copyRedirect} className="h-8 px-2.5">
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Limite Seguro Diário por Conta</Label>
            <Input
              type="number"
              min={1}
              max={50}
              value={dailyLimit}
              onChange={(e) => setDailyLimit(e.target.value)}
              className="h-8 w-28 text-xs font-mono tabular-nums"
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={savingCfg} className="h-8 text-xs">
              {savingCfg ? 'Salvando...' : 'Salvar Credenciais'}
            </Button>
          </div>
        </form>

        <div className="surface-1 p-5 space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-foreground">Contas Gmail Conectadas</div>
              <div className="text-xs text-muted-foreground">
                Cada conta adicionada multiplica a capacidade diária segura.
              </div>
            </div>
            <Button size="sm" onClick={handleConnectAccount} className="h-8 gap-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" />
              Conectar Conta Google
            </Button>
          </div>

          {accounts.length === 0 ? (
            <div className="surface-inset flex h-44 flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
              <Mail className="h-5 w-5" />
              <span>Nenhuma conta Gmail conectada ainda via OAuth2.</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {accounts.map((acc) => {
                const pct = Math.min(100, Math.round((acc.daily_sent_count / acc.daily_limit) * 100));
                return (
                  <div key={acc.email} className="surface-2 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-mono font-medium text-foreground">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{acc.email}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                          {acc.daily_sent_count}/{acc.daily_limit} hoje
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRemoveAccount(acc.email)}
                          className="h-7 px-2 text-xs"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                    <div className="h-1 w-full rounded-full bg-secondary overflow-hidden">
                      <div className="h-full bg-foreground" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Fila & Disparo + Inbox */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="surface-1 p-5 space-y-4 lg:col-span-5">
          <div className="text-sm font-semibold text-foreground">Disparo Cadenciado da Fila</div>
          <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
            <div className="surface-inset p-2.5">Pendentes: {queue?.pending ?? 0}</div>
            <div className="surface-inset p-2.5">Enviados: {queue?.sent ?? 0}</div>
            <div className="surface-inset p-2.5">Bounces: {queue?.bounced ?? 0}</div>
            <div className="surface-inset p-2.5">Respostas: {queue?.replied ?? 0}</div>
          </div>
          <div className="flex items-end gap-3 pt-1">
            <div className="space-y-1">
              <Label className="text-xs">Qtd. por Lote (1–15)</Label>
              <Input
                type="number"
                min={1}
                max={15}
                value={batchCount}
                onChange={(e) => setBatchCount(e.target.value)}
                className="h-8 w-24 text-xs font-mono tabular-nums"
              />
            </div>
            <Button
              size="sm"
              onClick={handleSendBatch}
              disabled={sendingBatch || accounts.length === 0 || (queue?.pending ?? 0) === 0}
              className="h-8 gap-1.5 text-xs"
            >
              <Send className="h-3.5 w-3.5" />
              {sendingBatch ? 'Enviando...' : 'Disparar Lote Agora'}
            </Button>
          </div>
        </div>

        <div className="surface-1 p-5 space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Inbox className="h-4 w-4" />
              <span>Respostas & Caixa de Entrada</span>
            </div>
            <Button variant="outline" size="sm" onClick={() => inboxQuery.refetch()} className="h-7 gap-1 text-xs">
              <RefreshCw className="h-3 w-3" />
              Atualizar
            </Button>
          </div>

          {messages.length === 0 ? (
            <div className="surface-inset p-6 text-center text-xs text-muted-foreground">
              Conecte uma conta Gmail para acompanhar respostas em tempo real aqui.
            </div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {messages.map((m) => (
                <div key={m.id} className="surface-inset p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-foreground truncate">{m.from}</span>
                    <span className="font-mono text-[10px] text-muted-foreground shrink-0">{m.account}</span>
                  </div>
                  <div className="text-foreground/90 font-medium truncate">{m.subject}</div>
                  <div className="text-[11px] text-muted-foreground line-clamp-1">{m.snippet}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
