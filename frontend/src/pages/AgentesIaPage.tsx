import { Link } from 'react-router-dom';
import { ArrowRight, Bot, BrainCircuit, MessageSquareCode, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function AgentesIaPage() {
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight text-foreground">Agentes de IA</h1>
            <Badge variant="outline" className="font-mono text-[10px]">
              Em breve
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Geração de copy personalizada, qualificação automática e respostas assistidas por OpenAI, Claude ou Gateway próprio.
          </p>
        </div>

        <Button asChild variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
          <Link to="/inicio">
            Configurar IA na Campanha
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="surface-1 rounded-xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Bot className="h-4 w-4" />
            <span>Agente de Abordagem</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Lê o Raio-X do site (GTM, pixels, stack, CNPJ) e redige e-mails sob medida usando o provedor configurado na campanha.
          </p>
        </div>

        <div className="surface-1 rounded-xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <BrainCircuit className="h-4 w-4" />
            <span>Memória por Lead</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Contexto isolado por empresa e campanha para manter continuidade quando o decisor responder no Gmail.
          </p>
        </div>

        <div className="surface-1 rounded-xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <MessageSquareCode className="h-4 w-4" />
            <span>Gateway &amp; MCP Integrados</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Compatível com OpenAI, Anthropic Claude, Gemini, gateways OpenAI-compatible e chamadas diretas via servidor MCP.
          </p>
        </div>
      </div>

      <div className="surface-inset rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Sparkles className="h-4 w-4 text-foreground shrink-0" />
          <div className="text-xs text-muted-foreground">
            Você já pode vincular sua API Key opcional (OpenAI, Claude ou Gateway) no passo <strong className="text-foreground">03. APIs Opcionais</strong> ao criar uma campanha.
          </div>
        </div>
        <Button asChild size="sm" variant="secondary" className="h-8 text-xs">
          <Link to="/gmail">Ir para Gmail &amp; Envios</Link>
        </Button>
      </div>
    </div>
  );
}
