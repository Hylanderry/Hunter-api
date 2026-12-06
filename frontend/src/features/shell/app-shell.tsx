import { Outlet, NavLink } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ChartBar,
  MagnifyingGlass,
  Users,
  Tag,
  Megaphone,
  CalendarBlank,
  ChatCircle,
  WhatsappLogo,
  Lightning,
  Gear,
  BookOpen,
  SquaresFour,
  ListDashes,
  DotsThree,
  X,
  SidebarSimple,
} from '@phosphor-icons/react'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { hunterApi, queryKeys } from '@/lib/api'

interface NavItem {
  label: string
  to: string
  icon: React.ElementType
  comingSoon?: boolean
}

const mainNavItems: NavItem[] = [
  { label: 'Dashboard',     to: '/app/dashboard',    icon: ChartBar },
  { label: 'Hunter',        to: '/app/hunter',       icon: MagnifyingGlass },
  { label: 'Tarefas',       to: '/app/hunter/jobs',  icon: ListDashes },
  { label: 'Leads',         to: '/app/leads',        icon: Users },
  { label: 'Segmentos',     to: '/app/segments',     icon: Tag },
  { label: 'Campanhas',     to: '/app/campaigns',    icon: Megaphone,     comingSoon: true },
  { label: 'Calendário',    to: '/app/calendar',     icon: CalendarBlank, comingSoon: true },
  { label: 'Inbox',         to: '/app/inbox',        icon: ChatCircle,    comingSoon: true },
  { label: 'WhatsApps',     to: '/app/whatsapp',     icon: WhatsappLogo,  comingSoon: true },
  { label: 'Integrações',   to: '/app/integrations', icon: Lightning,     comingSoon: true },
  { label: 'Workspaces',    to: '/app/workspaces',   icon: SquaresFour,   comingSoon: true },
]

const secondaryNavItems: NavItem[] = [
  { label: 'Configurações', to: '/app/settings', icon: Gear },
  { label: 'Auditoria',     to: '/app/audit',    icon: BookOpen },
]

const dockPrimaryItems: NavItem[] = [
  { label: 'Dashboard', to: '/app/dashboard',   icon: ChartBar },
  { label: 'Hunter',    to: '/app/hunter',      icon: MagnifyingGlass },
  { label: 'Tarefas',   to: '/app/hunter/jobs', icon: ListDashes },
  { label: 'Leads',     to: '/app/leads',       icon: Users },
]

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false)
  const [moreSheetOpen, setMoreSheetOpen] = useState(false)

  const { data: health, isError } = useQuery({
    queryKey: queryKeys.health,
    queryFn: hunterApi.getHealth,
    staleTime: 1000 * 30,
  })

  const apiOnline = Boolean(health?.status === 'healthy' && !isError)

  return (
    <div className="flex h-dvh overflow-hidden bg-bg text-text">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden xl:flex flex-col z-40 glass-sidebar transition-all duration-200 ease-in-out shrink-0',
          collapsed ? 'w-20' : 'w-64'
        )}
        aria-label="Navegação desktop"
      >
        {/* Brand Topbar */}
        <div className="flex items-center justify-between h-14 px-4 border-b border-border/40 shrink-0">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-7 h-7 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
              <MagnifyingGlass size={16} weight="bold" className="text-primary" />
            </div>
            {!collapsed && <span className="font-bold text-sm tracking-tight truncate">Hunter</span>}
          </div>
          <button
            className="btn btn-ghost btn-sm p-1 text-text-muted hover:text-text"
            onClick={() => setCollapsed(!collapsed)}
            title={collapsed ? 'Expandir menu' : 'Recolher menu'}
          >
            <SidebarSimple size={18} />
          </button>
        </div>

        {/* API Status Pill */}
        {!collapsed && (
          <div className="px-3 py-2.5 border-b border-border/40 shrink-0">
            <NavLink
              to="/app/settings"
              className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-surface-elevated/40 border border-border/40 hover:border-primary/40 text-xs transition-colors"
            >
              <span className="flex items-center gap-2 truncate">
                <span className={cn('status-dot', apiOnline ? 'status-dot-connected' : 'status-dot-error')} />
                <span className="font-medium truncate">{apiOnline ? 'API Conectada' : 'API Offline'}</span>
              </span>
              {health?.leads_in_db !== undefined && (
                <span className="text-[10px] text-text-muted font-mono">{health.leads_in_db}</span>
              )}
            </NavLink>
          </div>
        )}

        {/* Main Nav */}
        <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
          {mainNavItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/app/dashboard' || item.to === '/app/hunter'}
              className={({ isActive }) =>
                cn(
                  'flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150',
                  isActive
                    ? 'bg-primary/15 text-primary border border-primary/20 font-semibold'
                    : 'text-text-muted hover:text-text hover:bg-surface-elevated/40',
                  item.comingSoon && 'opacity-70'
                )
              }
              title={collapsed ? item.label : undefined}
            >
              <span className="flex items-center gap-3 min-w-0">
                <item.icon size={18} className="shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed && item.comingSoon && (
                <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-warning/15 text-warning border border-warning/25 shrink-0">
                  Em breve
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Secondary Nav */}
        <div className="p-2 border-t border-border/40 space-y-1 shrink-0">
          {secondaryNavItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors',
                  isActive ? 'bg-primary/15 text-primary' : 'text-text-muted hover:text-text hover:bg-surface-elevated/40'
                )
              }
              title={collapsed ? item.label : undefined}
            >
              <item.icon size={18} className="shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          ))}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <header className="flex xl:hidden items-center justify-between h-14 px-4 border-b border-border/40 glass-topbar shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-md bg-primary/20 flex items-center justify-center">
              <MagnifyingGlass size={14} weight="bold" className="text-primary" />
            </div>
            <span className="font-bold text-sm">Hunter</span>
          </div>
          <NavLink to="/app/settings" className="flex items-center gap-2 text-xs text-text-muted">
            <span className={cn('status-dot', apiOnline ? 'status-dot-connected' : 'status-dot-error')} />
            <span>{apiOnline ? 'API Online' : 'Configurar API'}</span>
          </NavLink>
        </header>

        <main id="main-content" className="flex-1 overflow-y-auto pb-24 xl:pb-6">
          <div className="max-w-screen-2xl mx-auto p-4 md:p-6 space-y-6">
            <Outlet />
          </div>
        </main>

        {/* Mobile Floating Dock */}
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 xl:hidden w-[calc(100%-2rem)] max-w-md pb-safe">
          <nav className="flex items-center justify-around px-3 py-2 glass-dock shadow-2xl">
            {dockPrimaryItems.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/app/dashboard' || item.to === '/app/hunter'}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center gap-1 p-2 rounded-xl text-[10px] font-medium transition-all duration-150',
                    isActive ? 'text-primary bg-primary/10' : 'text-text-muted hover:text-text'
                  )
                }
              >
                <item.icon size={20} />
                <span>{item.label}</span>
              </NavLink>
            ))}

            <button
              onClick={() => setMoreSheetOpen(true)}
              className={cn(
                'flex flex-col items-center gap-1 p-2 rounded-xl text-[10px] font-medium text-text-muted hover:text-text',
                moreSheetOpen && 'text-primary bg-primary/10'
              )}
            >
              <DotsThree size={20} weight="bold" />
              <span>Mais</span>
            </button>
          </nav>
        </div>

        {/* Mobile More Bottom Sheet */}
        {moreSheetOpen && (
          <div className="fixed inset-0 z-50 flex items-end bg-bg/80 backdrop-blur-sm xl:hidden">
            <div className="w-full glass-panel border-t border-border rounded-t-2xl p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-border/40 pb-3">
                <span className="font-semibold text-sm">Todos os Módulos</span>
                <button
                  onClick={() => setMoreSheetOpen(false)}
                  className="btn btn-ghost btn-sm p-1 text-text-muted hover:text-text"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2">
                {mainNavItems.map(item => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMoreSheetOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex flex-col items-center justify-center p-3 rounded-xl gap-1.5 border border-border/40 text-xs text-center transition-all',
                        isActive ? 'bg-primary/20 text-primary border-primary/40' : 'bg-surface-elevated/40 text-text-muted hover:text-text'
                      )
                    }
                  >
                    <item.icon size={20} />
                    <span className="text-[11px] font-medium leading-tight">{item.label}</span>
                    {item.comingSoon && <span className="text-[9px] text-warning font-bold">Em breve</span>}
                  </NavLink>
                ))}
              </div>

              <div className="pt-4 border-t border-border/40 flex justify-around items-center text-xs text-text-muted">
                <NavLink to="/app/settings" onClick={() => setMoreSheetOpen(false)} className="hover:text-text">
                  Configurações
                </NavLink>
                <NavLink to="/app/audit" onClick={() => setMoreSheetOpen(false)} className="hover:text-text">
                  Auditoria
                </NavLink>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
