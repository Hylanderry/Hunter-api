import { ReactNode, useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  Bot,
  Crosshair,
  Database,
  HelpCircle,
  Layers,
  Mail,
  Maximize2,
  Menu,
  Minimize2,
  Pin,
  PinOff,
  Repeat,
  ScrollText,
  Settings2,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { HUnitLogo } from '@/components/brand/HUnitLogo';
import { ThemeQuickTrigger } from '@/components/theme/ThemeStudioModal';
import { useCampaigns, useHunterHealth, useScrapeStatus } from '@/hooks/useHunterData';
import { prefetchRoute } from '@/lib/routePrefetch';
import { useStudioUIStore } from '@/stores/studioStore';

interface NavEntry {
  to: string;
  label: string;
  icon: typeof BarChart3;
  group: 'operacao' | 'outreach' | 'dados' | 'sistema';
  badge?: string;
}

const NAV_ITEMS: NavEntry[] = [
  { to: '/painel', label: 'Dashboard', icon: BarChart3, group: 'operacao' },
  { to: '/prospeccao', label: 'Prospecção', icon: Crosshair, group: 'operacao' },
  { to: '/jobs', label: 'Jobs & Fila', icon: Activity, group: 'operacao' },
  { to: '/gmail', label: 'Gmail & Envios', icon: Mail, group: 'outreach' },
  { to: '/followup', label: 'Follow-up', icon: Repeat, group: 'outreach', badge: 'Em breve' },
  { to: '/ia', label: 'Agentes IA', icon: Bot, group: 'outreach', badge: 'Em breve' },
  { to: '/leads', label: 'Base de Leads', icon: Database, group: 'dados' },
  { to: '/segmentos', label: 'Segmentos', icon: Layers, group: 'dados' },
  { to: '/auditoria', label: 'Auditoria', icon: ScrollText, group: 'sistema' },
  { to: '/documentacao', label: 'Documentação', icon: BookOpen, group: 'sistema' },
  { to: '/ajuda', label: 'Ajuda', icon: HelpCircle, group: 'sistema' },
];

const GROUP_LABELS: Record<NavEntry['group'], string> = {
  operacao: 'Operação',
  outreach: 'Gmail & IA',
  dados: 'Inteligência',
  sistema: 'Sistema',
};

const SIDEBAR_PIN_KEY = 'hunter_sidebar_pinned_v2';

export function StudioShell({ children }: { children: ReactNode }) {
  const { setThemeModalOpen, selectedCampaignId } = useStudioUIStore();
  const campaignsQuery = useCampaigns();
  const health = useHunterHealth();
  const status = useScrapeStatus();
  const activeCampaign = (campaignsQuery.data?.campaigns || []).find((c) => c.id === selectedCampaignId);
  const location = useLocation();
  const navigate = useNavigate();

  const [pinned, setPinned] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = localStorage.getItem(SIDEBAR_PIN_KEY);
    return saved === null ? true : saved === '1';
  });
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const isExpanded = pinned || sidebarHovered;
  const collapsed = !isExpanded;

  const togglePin = () => {
    setPinned((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_PIN_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      if (!next) setSidebarHovered(false);
      return next;
    });
  };

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const activeRoute = NAV_ITEMS.find(
    (item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`),
  ) || NAV_ITEMS[0];
  const activeTitle = location.pathname.startsWith('/configuracoes') ? 'Configurações' : activeRoute.label;

  const renderNavGroups = (isCollapsed: boolean) => {
    const groups: NavEntry['group'][] = ['operacao', 'outreach', 'dados', 'sistema'];
    return (
      <div className="space-y-2">
        {groups.map((grp) => {
          const items = NAV_ITEMS.filter((i) => i.group === grp);
          return (
            <div key={grp} className="space-y-0.5">
              <div
                className={cn(
                  'h-4 px-2.5 text-[10px] font-medium uppercase tracking-[0.06em] text-muted-foreground/75 transition-opacity duration-150 flex items-center',
                  isCollapsed ? 'opacity-0 pointer-events-none select-none' : 'opacity-100',
                )}
              >
                {GROUP_LABELS[grp]}
              </div>
              {items.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onMouseEnter={() => prefetchRoute(item.to)}
                    onFocus={() => prefetchRoute(item.to)}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'group flex h-7 items-center gap-2.5 rounded-md px-2.5 text-[12px] font-medium transition-colors',
                      active
                        ? 'bg-secondary text-foreground border border-border'
                        : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground border border-transparent',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0 stroke-[1.75]" />
                    <span
                      className={cn(
                        'truncate flex-1 transition-opacity duration-150',
                        isCollapsed ? 'opacity-0 w-0 overflow-hidden' : 'opacity-100',
                      )}
                    >
                      {item.label}
                    </span>
                    {!isCollapsed && item.badge && (
                      <span className="shrink-0 rounded border border-border bg-secondary/80 px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          );
        })}
      </div>
    );
  };

  const activeJobsCount = (status.data?.queue?.queued_count ?? 0) + (status.data?.queue?.active_job_id ? 1 : 0);

  return (
    <div className="relative flex min-h-screen w-full text-foreground">
      {/* Sidebar Desktop (h-12 alinhado com header, Pin/Unpin + Hover-expand empurrando <main>) */}
      <aside
        onMouseEnter={() => {
          if (!pinned) setSidebarHovered(true);
        }}
        onMouseLeave={() => {
          if (!pinned) setSidebarHovered(false);
        }}
        className={cn(
          'sticky top-0 z-40 hidden h-screen shrink-0 flex-col border-r border-border bg-sidebar/80 backdrop-blur-xl transition-[width] duration-200 ease-out md:flex',
          isExpanded ? 'w-[228px]' : 'w-[58px]',
        )}
      >
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-border px-3">
          <button
            type="button"
            onClick={() => navigate('/inicio')}
            className="flex min-w-0 items-center focus:outline-none"
            aria-label="Ir para o Início"
          >
            <HUnitLogo collapsed={collapsed} />
          </button>

          <button
            type="button"
            onClick={togglePin}
            title={pinned ? 'Desafixar barra lateral' : 'Fixar barra lateral'}
            aria-label={pinned ? 'Desafixar barra lateral' : 'Fixar barra lateral'}
            className={cn(
              'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-all duration-150',
              collapsed ? 'opacity-0 w-0 overflow-hidden border-0 pointer-events-none' : 'opacity-100',
              pinned
                ? 'border-border bg-secondary/75 text-foreground hover:border-foreground/25'
                : 'border-transparent text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
            )}
          >
            {pinned ? <Pin className="h-3.5 w-3.5" /> : <PinOff className="h-3.5 w-3.5" />}
          </button>
        </div>

        {/* Abinha de Campanha ativa abaixo do Hunter (bolinha de status + setinha para trocar) */}
        {!collapsed && (
          <div className="shrink-0 border-b border-border px-2.5 py-2">
            <button
              type="button"
              onClick={() => navigate('/inicio')}
              className="w-full flex items-center justify-between gap-2 rounded-md border border-border bg-secondary/50 px-2.5 py-1.5 text-left hover:border-foreground/25 transition-colors cursor-pointer"
              title={activeCampaign?.pending_reason || 'Trocar ou gerenciar campanha'}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={cn(
                    'h-2 w-2 shrink-0 rounded-full',
                    activeCampaign?.status_health === 'red'
                      ? 'bg-red-500'
                      : activeCampaign?.status_health === 'yellow'
                        ? 'bg-amber-400'
                        : 'bg-emerald-500',
                  )}
                />
                <div className="min-w-0">
                  <div className="text-xs font-medium text-foreground truncate">
                    {activeCampaign ? activeCampaign.name : 'Selecionar campanha'}
                  </div>
                  {activeCampaign?.pending_reason && (
                    <div className="text-[10px] text-muted-foreground truncate">
                      {activeCampaign.pending_reason}
                    </div>
                  )}
                </div>
              </div>
              <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            </button>
          </div>
        )}

        <nav className="flex-1 overflow-hidden px-2 py-2.5">{renderNavGroups(collapsed)}</nav>

        <div className="shrink-0 border-t border-border p-2">
          <div className="flex items-center justify-between gap-1.5">
            <NavLink
              to="/configuracoes"
              onMouseEnter={() => prefetchRoute('/configuracoes')}
              onFocus={() => prefetchRoute('/configuracoes')}
              className={cn(
                'flex h-8 flex-1 min-w-0 items-center gap-2 rounded-md border px-2.5 text-[12px] font-medium transition-colors',
                collapsed && 'justify-center px-0',
                location.pathname === '/configuracoes'
                  ? 'border-border bg-secondary text-foreground'
                  : 'border-border bg-secondary/50 text-muted-foreground hover:text-foreground hover:border-foreground/25',
              )}
            >
              <Settings2 className="h-3.5 w-3.5 shrink-0" />
              {!collapsed && <span className="truncate">Configurações</span>}
            </NavLink>

            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
              aria-label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
              className={cn(
                'inline-flex h-8 shrink-0 items-center justify-center rounded-md border border-border bg-secondary/60 text-muted-foreground hover:text-foreground hover:border-foreground/25 transition-all duration-150',
                collapsed ? 'w-0 opacity-0 border-0 overflow-hidden pointer-events-none' : 'w-8 opacity-100',
              )}
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-sidebar-drawer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 flex md:hidden"
          >
            <div
              className="fixed inset-0 bg-black/55 backdrop-blur-[3px]"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: -268 }}
              animate={{ x: 0 }}
              exit={{ x: -268 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex h-full w-[264px] flex-col border-r border-border bg-sidebar/95 backdrop-blur-xl shadow-2xl"
            >
              <div className="flex h-12 items-center justify-between border-b border-border px-3">
                <HUnitLogo />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Fechar menu"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-secondary/75 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto px-2 py-3">{renderNavGroups(false)}</nav>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Área Principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border bg-background/70 px-4 backdrop-blur-xl shadow-[0_1px_12px_rgba(0,0,0,0.25)] sm:px-6">
          <div className="flex items-center gap-2 min-w-0 text-sm">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menu"
              className="inline-flex md:hidden h-8 w-8 items-center justify-center rounded-md border border-border bg-secondary text-foreground"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="font-medium text-muted-foreground truncate hidden sm:inline">Hunter</span>
            <span className="hidden sm:inline text-muted-foreground/40">/</span>
            <span className="font-medium text-foreground truncate">{activeTitle}</span>
          </div>

          <div className="flex items-center gap-2">
            {activeJobsCount > 0 && (
              <button
                type="button"
                onClick={() => navigate('/jobs')}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-secondary/75 px-2.5 text-xs font-mono tabular-nums text-foreground hover:border-foreground/25 transition-colors"
              >
                <Activity className="h-3.5 w-3.5 animate-pulse" />
                <span>{activeJobsCount} ativo(s)</span>
              </button>
            )}
            <ThemeQuickTrigger onClick={() => setThemeModalOpen(true)} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-6 sm:px-6">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
