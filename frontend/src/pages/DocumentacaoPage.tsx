import { useState } from 'react';
import { BookOpen, Check, Copy, Terminal, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface EndpointDoc {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  path: string;
  category: 'Sistema' | 'Campanhas' | 'Scraping & Raio-X' | 'Validação' | 'Leads & Export' | 'Gmail OAuth2';
  title: string;
  description: string;
  body?: string;
  curl: string;
}

const ENDPOINTS: EndpointDoc[] = [
  {
    method: 'GET',
    path: '/health',
    category: 'Sistema',
    title: 'Health & Métricas do Servidor',
    description: 'Retorna status da API, uptime e total de leads armazenados localmente.',
    curl: `curl -s http://127.0.0.1:3000/health`,
  },
  {
    method: 'GET',
    path: '/api/local-session',
    category: 'Sistema',
    title: 'Sessão Localhost (Sem Login)',
    description: 'Retorna o token Bearer local automaticamente para operação self-hosted em 127.0.0.1.',
    curl: `curl -s http://127.0.0.1:3000/api/local-session`,
  },
  {
    method: 'GET',
    path: '/api/campaigns',
    category: 'Campanhas',
    title: 'Listar Campanhas / Operações',
    description: 'Lista todas as campanhas de prospecção criadas com nicho, cidade e status.',
    curl: `curl -s -H "Authorization: Bearer SEU_TOKEN" http://127.0.0.1:3000/api/campaigns`,
  },
  {
    method: 'POST',
    path: '/api/campaigns',
    category: 'Campanhas',
    title: 'Criar Nova Campanha',
    description: 'Cria uma campanha estruturada para organizar scraping, validação e envios.',
    body: `{\n  "name": "Contabilidades SP",\n  "niche": "Contabilidade",\n  "city": "São Paulo, SP",\n  "limit": 50,\n  "enrich": true,\n  "validateEmail": true\n}`,
    curl: `curl -s -X POST -H "Authorization: Bearer SEU_TOKEN" -H "Content-Type: application/json" \\\n  -d '{"name":"Contabilidades SP","niche":"Contabilidade","city":"São Paulo, SP","limit":50}' \\\n  http://127.0.0.1:3000/api/campaigns`,
  },
  {
    method: 'POST',
    path: '/api/scrape/search',
    category: 'Scraping & Raio-X',
    title: 'Iniciar Busca Segmentada (Fila)',
    description: 'Enfileira busca em Google Maps + SERP Dorks com enriquecimento e validação SMTP opcionais.',
    body: `{\n  "query": "Clínica de Estética",\n  "city": "Curitiba, PR",\n  "limit": 30,\n  "enrich": true,\n  "validateEmail": true\n}`,
    curl: `curl -s -X POST -H "Authorization: Bearer SEU_TOKEN" -H "Content-Type: application/json" \\\n  -d '{"query":"Clínica de Estética","city":"Curitiba, PR","limit":30,"enrich":true,"validateEmail":true}' \\\n  http://127.0.0.1:3000/api/scrape/search`,
  },
  {
    method: 'POST',
    path: '/api/scrape/dorks/preview',
    category: 'Scraping & Raio-X',
    title: 'Preview de Google Dorks',
    description: 'Gera as queries de busca avançada (LinkedIn, Instagram, contato, CNPJ) antes de executar.',
    body: `{\n  "niche": "Clínica Odontológica",\n  "city": "Belo Horizonte, MG"\n}`,
    curl: `curl -s -X POST -H "Authorization: Bearer SEU_TOKEN" -H "Content-Type: application/json" \\\n  -d '{"niche":"Clínica Odontológica","city":"Belo Horizonte, MG"}' \\\n  http://127.0.0.1:3000/api/scrape/dorks/preview`,
  },
  {
    method: 'POST',
    path: '/api/scrape/site',
    category: 'Scraping & Raio-X',
    title: 'Raio-X de Site & Tags',
    description: 'Audita stack tecnológica, GTM, Meta/Google Pixels, SEO, SSL, links e e-mails expostos.',
    body: `{\n  "url": "https://empresa.com.br"\n}`,
    curl: `curl -s -X POST -H "Authorization: Bearer SEU_TOKEN" -H "Content-Type: application/json" \\\n  -d '{"url":"https://empresa.com.br"}' \\\n  http://127.0.0.1:3000/api/scrape/site`,
  },
  {
    method: 'GET',
    path: '/api/scrape/cnpj/:cnpj',
    category: 'Scraping & Raio-X',
    title: 'Consulta Cadastral CNPJ',
    description: 'Consulta razão social, QSA (sócios), CNAE, porte e situação cadastral via BrasilAPI/Receita.',
    curl: `curl -s -H "Authorization: Bearer SEU_TOKEN" http://127.0.0.1:3000/api/scrape/cnpj/00000000000191`,
  },
  {
    method: 'POST',
    path: '/api/validate-email',
    category: 'Validação',
    title: 'Validação Unitária SMTP + DNS',
    description: 'Verifica sintaxe, registros MX, SPF, DMARC, catch-all e handshake SMTP em tempo real.',
    body: `{\n  "email": "contato@empresa.com.br",\n  "strict": false\n}`,
    curl: `curl -s -X POST -H "Authorization: Bearer SEU_TOKEN" -H "Content-Type: application/json" \\\n  -d '{"email":"contato@empresa.com.br","strict":false}' \\\n  http://127.0.0.1:3000/api/validate-email`,
  },
  {
    method: 'POST',
    path: '/api/validate-emails',
    category: 'Validação',
    title: 'Validação em Lote (Batch)',
    description: 'Valida múltiplos e-mails de uma só vez retornando entregabilidade e risco por endereço.',
    body: `{\n  "emails": ["contato@a.com.br", "vendas@b.com.br"],\n  "strict": true\n}`,
    curl: `curl -s -X POST -H "Authorization: Bearer SEU_TOKEN" -H "Content-Type: application/json" \\\n  -d '{"emails":["contato@a.com.br","vendas@b.com.br"],"strict":true}' \\\n  http://127.0.0.1:3000/api/validate-emails`,
  },
  {
    method: 'GET',
    path: '/api/leads',
    category: 'Leads & Export',
    title: 'Listar Leads da Base Local',
    description: 'Suporta filtros por status, niche, search, min_score, limit e offset.',
    curl: `curl -s -H "Authorization: Bearer SEU_TOKEN" "http://127.0.0.1:3000/api/leads?limit=50"`,
  },
  {
    method: 'GET',
    path: '/api/export/csv | /xlsx | /json',
    category: 'Leads & Export',
    title: 'Exportação de Leads',
    description: 'Gera arquivo pronto para CRM/planilhas em CSV, Excel (.xlsx) ou JSON.',
    curl: `curl -s -H "Authorization: Bearer SEU_TOKEN" "http://127.0.0.1:3000/api/export/csv" -o leads.csv`,
  },
  {
    method: 'POST',
    path: '/api/gmail/config',
    category: 'Gmail OAuth2',
    title: 'Salvar Credenciais OAuth2 Google',
    description: 'Configura Client ID, Client Secret e cota diária segura por conta (padrão 15/dia).',
    body: `{\n  "clientId": "SEU_CLIENT_ID.apps.googleusercontent.com",\n  "clientSecret": "SEU_CLIENT_SECRET",\n  "dailyLimitPerAccount": 15\n}`,
    curl: `curl -s -X POST -H "Authorization: Bearer SEU_TOKEN" -H "Content-Type: application/json" \\\n  -d '{"clientId":"...","clientSecret":"...","dailyLimitPerAccount":15}' \\\n  http://127.0.0.1:3000/api/gmail/config`,
  },
  {
    method: 'GET',
    path: '/api/gmail/oauth/url',
    category: 'Gmail OAuth2',
    title: 'Gerar URL de Conexão Multi-Conta',
    description: 'Retorna a URL oficial do Google OAuth2 para autorizar uma nova conta Gmail.',
    curl: `curl -s -H "Authorization: Bearer SEU_TOKEN" http://127.0.0.1:3000/api/gmail/oauth/url`,
  },
  {
    method: 'POST',
    path: '/api/gmail/send-batch',
    category: 'Gmail OAuth2',
    title: 'Disparo Cadenciado via Gmail API',
    description: 'Envia e-mails distribuindo entre as contas conectadas com base na cota diária disponível.',
    body: `{\n  "leadIds": ["lead_1", "lead_2"],\n  "accountEmail": "auto",\n  "delayMs": 1200\n}`,
    curl: `curl -s -X POST -H "Authorization: Bearer SEU_TOKEN" -H "Content-Type: application/json" \\\n  -d '{"leadIds":["lead_1"],"accountEmail":"auto","delayMs":1200}' \\\n  http://127.0.0.1:3000/api/gmail/send-batch`,
  },
  {
    method: 'GET',
    path: '/api/gmail/inbox',
    category: 'Gmail OAuth2',
    title: 'Ler Respostas Recebidas',
    description: 'Consulta mensagens recentes da caixa de entrada de uma conta Gmail conectada.',
    curl: `curl -s -H "Authorization: Bearer SEU_TOKEN" "http://127.0.0.1:3000/api/gmail/inbox?email=sua@conta.com"`,
  },
];

const CATEGORIES = ['Todas', 'Sistema', 'Campanhas', 'Scraping & Raio-X', 'Validação', 'Leads & Export', 'Gmail OAuth2'] as const;

export default function DocumentacaoPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('Todas');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const filtered = ENDPOINTS.filter((ep) => {
    const matchCat = category === 'Todas' || ep.category === category;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      ep.path.toLowerCase().includes(q) ||
      ep.title.toLowerCase().includes(q) ||
      ep.description.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPath(id);
      setTimeout(() => setCopiedPath(null), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-foreground">Documentação da API</h1>
          <p className="text-xs text-muted-foreground">
            Referência completa dos endpoints REST, formatos JSON e exemplos cURL prontos para copiar.
          </p>
        </div>
        <Badge variant="outline" className="font-mono">
          Base: http://127.0.0.1:3000
        </Badge>
      </header>

      <div className="surface-1 rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar endpoint, método ou recurso..."
              className="pl-9 font-mono text-xs"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-foreground text-background'
                    : 'surface-inset text-muted-foreground hover:text-foreground'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((ep) => {
          const id = `${ep.method}-${ep.path}`;
          const copied = copiedPath === id;
          return (
            <div key={id} className="surface-2 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0">
                    <Badge variant={ep.method === 'GET' ? 'secondary' : 'default'} className="font-mono text-[10px]">
                      {ep.method}
                    </Badge>
                    <code className="text-xs font-mono text-foreground truncate">{ep.path}</code>
                  </div>
                  <Badge variant="outline" className="text-[10px]">
                    {ep.category}
                  </Badge>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">{ep.title}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{ep.description}</p>
                </div>
                {ep.body && (
                  <div className="surface-inset rounded-lg p-3">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-1.5">
                      Payload JSON
                    </div>
                    <pre className="text-[11px] font-mono text-foreground overflow-x-auto leading-relaxed">
                      {ep.body}
                    </pre>
                  </div>
                )}
              </div>

              <div className="surface-inset rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                    <Terminal className="w-3 h-3" /> Exemplo cURL
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-6 px-2 text-[11px]"
                    onClick={() => handleCopy(ep.curl, id)}
                  >
                    {copied ? <Check className="w-3 h-3 mr-1" /> : <Copy className="w-3 h-3 mr-1" />}
                    {copied ? 'Copiado' : 'Copiar'}
                  </Button>
                </div>
                <pre className="text-[11px] font-mono text-muted-foreground overflow-x-auto whitespace-pre-wrap break-all">
                  {ep.curl}
                </pre>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="surface-1 rounded-xl p-10 text-center text-sm text-muted-foreground">
          <BookOpen className="w-5 h-5 mx-auto mb-2 opacity-60" />
          Nenhum endpoint encontrado para &ldquo;{search}&rdquo;.
        </div>
      )}
    </div>
  );
}
