import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  AlertTriangle,
  CheckSquare,
  Download,
  ExternalLink,
  Mail,
  MailCheck,
  Search,
  Send,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { PageSkeleton } from '@/components/common/LoadingSkeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  useCampaigns,
  useDeleteLeadMutation,
  useLeads,
  useOutreachQueue,
  usePresets,
  useUpdateLeadMutation,
} from '@/hooks/useHunterData';
import { hunterApi } from '@/lib/hunterApi';
import { useStudioUIStore } from '@/stores/studioStore';
import type { Lead } from '@/types/hunter';

const MODAL_EASE = [0.22, 1, 0.36, 1] as const;

const RISKY_DELIVERABILITY = new Set(['catch_all_risky', 'unconfigured_risky', 'undeliverable']);

function isLeadReadyForOutreach(lead: Lead) {
  if (!lead.email) return false;
  if (lead.email_deliverability === 'deliverable') return true;
  if (!lead.email_deliverability && (lead.email_score ?? 0) >= 60) return true;
  return false;
}

function isLeadRiskyOrNoEmail(lead: Lead) {
  if (!lead.email) return true;
  return RISKY_DELIVERABILITY.has(lead.email_deliverability || '');
}

export default function LeadsPage() {
  const navigate = useNavigate();
  const { selectedCampaignId } = useStudioUIStore();
  const campaignsQuery = useCampaigns();
  const activeCampaign = (campaignsQuery.data?.campaigns || []).find((c) => c.id === selectedCampaignId);
  const [scopeMode, setScopeMode] = useState<'campaign' | 'all'>('campaign');

  const [search, setSearch] = useState('');
  const [nicheFilter, setNicheFilter] = useState('all');
  const [activeTab, setActiveTab] = useState('ready');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);

  const presets = usePresets();
  const leadsQuery = useLeads({
    limit: 200,
    niche: nicheFilter === 'all' ? undefined : nicheFilter,
    campaign_id: scopeMode === 'campaign' && selectedCampaignId ? selectedCampaignId : undefined,
  });
  const outreachQueue = useOutreachQueue();
  const updateLead = useUpdateLeadMutation();
  const deleteLead = useDeleteLeadMutation();

  const allLeads = useMemo(() => {
    const list = leadsQuery.data?.leads || [];
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter(
      (l) =>
        (l.company || '').toLowerCase().includes(q) ||
        (l.email || '').toLowerCase().includes(q) ||
        (l.city || '').toLowerCase().includes(q) ||
        (l.website || '').toLowerCase().includes(q),
    );
  }, [leadsQuery.data, search]);

  const readyLeads = useMemo(() => allLeads.filter(isLeadReadyForOutreach), [allLeads]);
  const riskyLeads = useMemo(() => allLeads.filter(isLeadRiskyOrNoEmail), [allLeads]);
  const queueItems = useMemo(() => {
    const items = outreachQueue.data?.items || [];
    if (!search.trim()) return items;
    const q = search.toLowerCase();
    return items.filter(
      (item) =>
        (item.company || '').toLowerCase().includes(q) ||
        (item.email || '').toLowerCase().includes(q) ||
        (item.subject || '').toLowerCase().includes(q),
    );
  }, [outreachQueue.data, search]);

  const currentTabLeads = useMemo(() => {
    if (activeTab === 'ready') return readyLeads;
    if (activeTab === 'risky') return riskyLeads;
    return allLeads;
  }, [activeTab, readyLeads, riskyLeads, allLeads]);

  if (leadsQuery.isLoading && !leadsQuery.data) {
    return <PageSkeleton variant="split" />;
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAllCurrent = () => {
    const ids = currentTabLeads.map((l) => l.id);
    const allSelected = ids.length > 0 && ids.every((id) => selectedIds.includes(id));
    setSelectedIds(allSelected ? [] : ids);
  };

  const handleExport = async (format: 'csv' | 'xlsx' | 'json') => {
    try {
      await hunterApi.downloadExport(format);
      toast.success(`Exportação ${format.toUpperCase()} concluída.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao exportar');
    }
  };

  const handleStatusChange = async (lead: Lead, nextStatus: string) => {
    try {
      const res = await updateLead.mutateAsync({ id: lead.id, patch: { status: nextStatus } });
      setSelectedLead(res.lead);
      toast.success('Status atualizado.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao atualizar lead');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteLead.mutateAsync(id);
      setSelectedLead(null);
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      toast.success('Lead removido.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao remover lead');
    }
  };

  const handleBulkStatus = async (status: string) => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      await Promise.all(selectedIds.map((id) => updateLead.mutateAsync({ id, patch: { status } })));
      toast.success(`${selectedIds.length} leads atualizados para "${status}".`);
      setSelectedIds([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro na ação em lote');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      await Promise.all(selectedIds.map((id) => deleteLead.mutateAsync(id)));
      toast.success(`${selectedIds.length} leads removidos.`);
      setSelectedIds([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao excluir lote');
    } finally {
      setBulkBusy(false);
    }
  };

  const renderLeadTable = (rows: Lead[]) => (
    <div className="surface-1 overflow-x-auto rounded-xl">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-border text-[11px] text-muted-foreground">
          <tr>
            <th className="px-4 py-2.5 w-10">
              <Checkbox
                checked={rows.length > 0 && rows.every((r) => selectedIds.includes(r.id))}
                onCheckedChange={toggleSelectAllCurrent}
                aria-label="Selecionar todos"
              />
            </th>
            <th className="px-4 py-2.5 font-medium">Empresa</th>
            <th className="px-4 py-2.5 font-medium">E-mail / Entregabilidade</th>
            <th className="px-4 py-2.5 font-medium">WhatsApp</th>
            <th className="px-4 py-2.5 font-medium">Cidade</th>
            <th className="px-4 py-2.5 font-medium">Score</th>
            <th className="px-4 py-2.5 font-medium">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                Nenhum lead nesta categoria para os filtros aplicados.
              </td>
            </tr>
          ) : (
            rows.map((lead) => (
              <tr
                key={lead.id}
                onClick={() => setSelectedLead(lead)}
                className="cursor-pointer hover:bg-secondary/40 transition-colors"
              >
                <td className="px-4 py-2.5" onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={selectedIds.includes(lead.id)}
                    onCheckedChange={() => toggleSelect(lead.id)}
                    aria-label={`Selecionar ${lead.company}`}
                  />
                </td>
                <td className="px-4 py-2.5 font-medium text-foreground">
                  <div>{lead.company}</div>
                  {lead.website && (
                    <div className="text-[11px] font-mono text-muted-foreground truncate max-w-[220px]">
                      {lead.website}
                    </div>
                  )}
                </td>
                <td className="px-4 py-2.5 font-mono text-[11px]">
                  <div>{lead.email || '—'}</div>
                  {lead.email_deliverability && (
                    <span className="text-[10px] text-muted-foreground">{lead.email_deliverability}</span>
                  )}
                </td>
                <td className="px-4 py-2.5 font-mono text-[11px] tabular-nums">
                  {lead.whatsapp || lead.phone || '—'}
                </td>
                <td className="px-4 py-2.5 text-muted-foreground">{lead.city || '—'}</td>
                <td className="px-4 py-2.5 font-mono tabular-nums">{lead.lead_score ?? 0}</td>
                <td className="px-4 py-2.5">
                  <span className="surface-inset px-2 py-0.5 rounded text-[10px] font-mono">{lead.status}</span>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-foreground">
            {activeCampaign && scopeMode === 'campaign'
              ? `Leads · ${activeCampaign.name}`
              : 'Tabelas Separadas de Leads'}
          </h1>
          <p className="text-xs text-muted-foreground font-mono tabular-nums">
            {leadsQuery.data?.total ?? allLeads.length} leads neste recorte · {readyLeads.length} prontos · {queueItems.length} na fila/enviados
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeCampaign && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setScopeMode((m) => (m === 'campaign' ? 'all' : 'campaign'))}
              className="h-8 text-xs"
            >
              {scopeMode === 'campaign' ? 'Ver Base Geral' : 'Isolar na Campanha'}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => handleExport('csv')} className="h-8 gap-1.5 text-xs">
            <Download className="h-3.5 w-3.5" />
            CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport('xlsx')} className="h-8 gap-1.5 text-xs">
            <Download className="h-3.5 w-3.5" />
            Excel
          </Button>
        </div>
      </header>

      <div className="surface-1 p-3 rounded-xl flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar por empresa, e-mail, cidade ou site..."
            className="h-8 pl-8 text-xs"
          />
        </div>
        <div className="w-56">
          <Select value={nicheFilter} onValueChange={setNicheFilter}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="Todos os nichos" />
            </SelectTrigger>
            <SelectContent className="surface-3">
              <SelectItem value="all">Todos os nichos</SelectItem>
              {(presets.data?.niches || []).map((n) => (
                <SelectItem key={n.id} value={n.id}>
                  {n.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {selectedIds.length > 0 && activeTab !== 'queue' && (
        <div className="surface-2 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 font-mono">
            <CheckSquare className="h-3.5 w-3.5" />
            <span>{selectedIds.length} selecionado(s)</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" disabled={bulkBusy} onClick={() => handleBulkStatus('qualified')} className="h-7 text-xs">
              Marcar Qualified
            </Button>
            <Button size="sm" variant="secondary" disabled={bulkBusy} onClick={() => handleBulkStatus('contacted')} className="h-7 text-xs">
              Marcar Contacted
            </Button>
            <Button size="sm" variant="default" disabled={bulkBusy} onClick={() => navigate('/gmail')} className="h-7 gap-1 text-xs">
              <Send className="h-3 w-3" />
              Ir para Gmail
            </Button>
            <Button size="sm" variant="outline" disabled={bulkBusy} onClick={handleBulkDelete} className="h-7 gap-1 text-xs">
              <Trash2 className="h-3 w-3" />
              Excluir
            </Button>
          </div>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v); setSelectedIds([]); }} className="space-y-4">
        <TabsList className="surface-inset flex flex-wrap h-auto w-full sm:w-fit gap-1 p-1">
          <TabsTrigger value="ready" className="text-xs gap-1.5">
            <MailCheck className="h-3.5 w-3.5" />
            Prontos p/ Envio
            <Badge variant="secondary" className="font-mono text-[10px] px-1.5 py-0">
              {readyLeads.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="queue" className="text-xs gap-1.5">
            <Mail className="h-3.5 w-3.5" />
            Fila Outreach &amp; Enviados
            <Badge variant="secondary" className="font-mono text-[10px] px-1.5 py-0">
              {queueItems.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="risky" className="text-xs gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5" />
            Risco / Sem E-mail
            <Badge variant="secondary" className="font-mono text-[10px] px-1.5 py-0">
              {riskyLeads.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="all" className="text-xs gap-1.5">
            <Users className="h-3.5 w-3.5" />
            Todos
            <Badge variant="secondary" className="font-mono text-[10px] px-1.5 py-0">
              {allLeads.length}
            </Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ready">{renderLeadTable(readyLeads)}</TabsContent>

        <TabsContent value="queue">
          <div className="surface-1 overflow-x-auto rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-[11px] text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Empresa</th>
                  <th className="px-4 py-2.5 font-medium">Destinatário</th>
                  <th className="px-4 py-2.5 font-medium">Assunto</th>
                  <th className="px-4 py-2.5 font-medium">Conta / Origem</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {queueItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                      Nenhum registro na fila de outreach ainda. Dispare envios em Gmail &amp; Envios.
                    </td>
                  </tr>
                ) : (
                  queueItems.map((item, idx) => (
                    <tr key={item.id || `${item.email}-${idx}`} className="hover:bg-secondary/40 transition-colors">
                      <td className="px-4 py-2.5 font-medium text-foreground">{item.company || '—'}</td>
                      <td className="px-4 py-2.5 font-mono text-[11px]">{item.email || '—'}</td>
                      <td className="px-4 py-2.5 text-muted-foreground truncate max-w-[260px]">{item.subject || '—'}</td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-muted-foreground">
                        {item.fromAccount || '—'}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="surface-inset px-2 py-0.5 rounded text-[10px] font-mono">
                          {item.status || 'pending'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="risky">{renderLeadTable(riskyLeads)}</TabsContent>
        <TabsContent value="all">{renderLeadTable(allLeads)}</TabsContent>
      </Tabs>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {selectedLead && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: MODAL_EASE }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
                onClick={() => setSelectedLead(null)}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.97, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97, y: 8 }}
                  transition={{ duration: 0.2, ease: MODAL_EASE }}
                  className="surface-3 w-full max-w-xl p-5 space-y-4 max-h-[85vh] overflow-y-auto rounded-xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-start justify-between gap-4 border-b border-border pb-3">
                    <div>
                      <h2 className="text-base font-semibold text-foreground">{selectedLead.company}</h2>
                      <div className="text-xs font-mono text-muted-foreground">
                        {selectedLead.cnpj || selectedLead.niche || 'Lead B2B'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedLead(null)}
                      className="rounded-md p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                      aria-label="Fechar"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2 font-mono">
                    <div className="surface-inset p-2.5 rounded">E-mail: {selectedLead.email || '—'}</div>
                    <div className="surface-inset p-2.5 rounded">WhatsApp: {selectedLead.whatsapp || '—'}</div>
                    <div className="surface-inset p-2.5 rounded">Cidade: {selectedLead.city || '—'}</div>
                    <div className="surface-inset p-2.5 rounded">
                      Entregabilidade: {selectedLead.email_deliverability || '—'}
                    </div>
                  </div>

                  {selectedLead.website && (
                    <a
                      href={selectedLead.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Abrir site da empresa
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}

                  {(selectedLead.tech_stack || []).length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-medium text-foreground">Stack Detectada</div>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedLead.tech_stack?.map((t) => (
                          <span key={t} className="surface-2 px-2 py-0.5 rounded text-[11px]">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                    <div className="w-44">
                      <Select
                        value={selectedLead.status}
                        onValueChange={(val) => handleStatusChange(selectedLead, val)}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="surface-3">
                          <SelectItem value="new">new</SelectItem>
                          <SelectItem value="enriched">enriched</SelectItem>
                          <SelectItem value="contacted">contacted</SelectItem>
                          <SelectItem value="qualified">qualified</SelectItem>
                          <SelectItem value="archived">archived</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(selectedLead.id)}
                      disabled={deleteLead.isPending}
                      className="h-8 gap-1.5 text-xs"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remover Lead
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
