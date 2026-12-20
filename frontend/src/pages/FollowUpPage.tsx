import { Link } from 'react-router-dom';
import { ArrowRight, Clock, MailCheck, Repeat } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function FollowUpPage() {
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight text-foreground">Follow-up Automático</h1>
            <Badge variant="outline" className="font-mono text-[10px]">
              Em breve
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Cadências de acompanhamento D+2, D+5 e D+10 na mesma thread do Gmail com pausa automática ao detectar resposta.
          </p>
        </div>

        <Button asChild variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
          <Link to="/gmail">
            Abrir Gmail &amp; Envios
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="surface-1 rounded-xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Repeat className="h-4 w-4" />
            <span>Sequência na Mesma Thread</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Envia toques de acompanhamento mantendo o histórico da conversa original via Gmail API (`threadId`).
          </p>
        </div>

        <div className="surface-1 rounded-xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Clock className="h-4 w-4" />
            <span>Janelas &amp; Cota Segura</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Respeita o limite diário por conta Gmail conectada, priorizando respostas humanas antes de novos disparos.
          </p>
        </div>

        <div className="surface-1 rounded-xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <MailCheck className="h-4 w-4" />
            <span>Stop-on-Reply</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Interrompe automaticamente a cadência assim que o lead responde ou retorna bounce.
          </p>
        </div>
      </div>
    </div>
  );
}
