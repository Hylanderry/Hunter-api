import { useState } from 'react';
import { Check, Copy, ExternalLink, HelpCircle, Mail, Server, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const CALLBACK_URI = 'http://127.0.0.1:3000/api/gmail/oauth/callback';

const SCOPES = [
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/userinfo.email',
];

export default function AjudaPage() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="space-y-6">
      <header className="border-b border-border pb-4">
        <h1 className="text-lg font-semibold tracking-tight text-foreground">Central de Ajuda &amp; Guias</h1>
        <p className="text-xs text-muted-foreground">
          Passo a passo para conectar múltiplas contas Gmail via Google Cloud OAuth2, operar Self-Hosted e evitar spam.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 surface-1 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-foreground" />
              <h2 className="text-base font-semibold">Conectar Múltiplas Contas Gmail (Google OAuth2)</h2>
            </div>
            <Badge variant="secondary">Obrigatório p/ Envios</Badge>
          </div>

          <ol className="space-y-4 text-sm">
            <li className="surface-inset rounded-lg p-4 space-y-1.5">
              <div className="font-semibold text-foreground">1. Criar projeto no Google Cloud Console</div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Acesse o{' '}
                <a
                  href="https://console.cloud.google.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                >
                  Google Cloud Console <ExternalLink className="w-3 h-3" />
                </a>
                , crie um novo projeto (ex.: <code className="font-mono">Hunter-Outreach</code>) e ative a{' '}
                <strong className="text-foreground">Gmail API</strong> em <em>APIs e Serviços &gt; Biblioteca</em>.
              </p>
            </li>

            <li className="surface-inset rounded-lg p-4 space-y-2">
              <div className="font-semibold text-foreground">2. Configurar Tela de Consentimento OAuth</div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Em <em>Tela de permissão OAuth</em>, selecione <strong className="text-foreground">Externo</strong>. Em{' '}
                <strong className="text-foreground">Usuários de teste</strong>, adicione todos os endereços Gmail que você pretende conectar ao painel.
              </p>
              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-mono text-muted-foreground">Escopos recomendados:</div>
                <div className="flex flex-wrap gap-1.5">
                  {SCOPES.map((s) => (
                    <code key={s} className="text-[11px] font-mono surface-2 px-2 py-1 rounded">
                      {s}
                    </code>
                  ))}
                </div>
              </div>
            </li>

            <li className="surface-inset rounded-lg p-4 space-y-2">
              <div className="font-semibold text-foreground">3. Criar ID do Cliente OAuth (Aplicativo da Web)</div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Vá em <em>Credenciais &gt; Criar credenciais &gt; ID do cliente OAuth</em> (Tipo: Aplicativo da Web) e adicione exatamente este URI de redirecionamento autorizado:
              </p>
              <div className="flex items-center justify-between gap-2 surface-2 rounded-lg px-3 py-2">
                <code className="text-xs font-mono text-foreground break-all">{CALLBACK_URI}</code>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="shrink-0 h-7 px-2 text-xs"
                  onClick={() => copyText(CALLBACK_URI, 'callback')}
                >
                  {copiedId === 'callback' ? <Check className="w-3.5 h-3.5 mr-1" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
                  {copiedId === 'callback' ? 'Copiado' : 'Copiar'}
                </Button>
              </div>
            </li>

            <li className="surface-inset rounded-lg p-4 space-y-1.5">
              <div className="font-semibold text-foreground">4. Colar Client ID &amp; Client Secret no Módulo Gmail</div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Abra a página <strong className="text-foreground">Gmail &amp; Envios</strong>, salve seu <code className="font-mono">Client ID</code> e{' '}
                <code className="font-mono">Client Secret</code>, e clique em <strong className="text-foreground">Conectar Conta Gmail</strong> quantas vezes quiser para adicionar várias contas em rotação.
              </p>
            </li>
          </ol>
        </div>

        <div className="space-y-6">
          <div className="surface-1 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-foreground" />
              <h3 className="text-sm font-semibold">Boas Práticas Anti-Spam</h3>
            </div>
            <ul className="space-y-2.5 text-xs text-muted-foreground leading-relaxed">
              <li className="surface-inset rounded-lg p-3">
                <strong className="text-foreground block mb-0.5">Cota Segura: 15 e-mails/dia por conta</strong>
                Mantenha entre 10 e 15 envios por conta nova e distribua entre 3+ contas conectadas.
              </li>
              <li className="surface-inset rounded-lg p-3">
                <strong className="text-foreground block mb-0.5">Valide SMTP antes de disparar</strong>
                Use sempre a aba <strong className="text-foreground">Prontos p/ Envio</strong> (somente leads <code className="font-mono">deliverable</code>) para evitar bounces.
              </li>
              <li className="surface-inset rounded-lg p-3">
                <strong className="text-foreground block mb-0.5">Cadência e Intervalo</strong>
                O disparador em lote aguarda um delay entre mensagens para manter comportamento humano natural.
              </li>
            </ul>
          </div>

          <div className="surface-1 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-foreground" />
              <h3 className="text-sm font-semibold">Operação Self-Hosted (Sem Login)</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Em <code className="font-mono">http://127.0.0.1:3000</code>, o painel obtém automaticamente sua sessão via{' '}
              <code className="font-mono">/api/local-session</code>. Todos os dados ficam salvos localmente em <code className="font-mono">data/</code>.
            </p>
            <div className="surface-inset rounded-lg p-3 flex items-start gap-2 text-xs text-muted-foreground">
              <HelpCircle className="w-4 h-4 shrink-0 mt-0.5 text-foreground" />
              <span>Para reiniciar ou subir em outra porta, ajuste <code className="font-mono">PORT</code> no <code className="font-mono">.env</code> e atualize o URI no Google Cloud.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
