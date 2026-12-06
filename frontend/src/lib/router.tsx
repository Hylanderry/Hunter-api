import { createBrowserRouter, Navigate } from 'react-router-dom'
import { lazy, Suspense, type ReactNode } from 'react'
import { PageLoader } from '@/components/ui/page-loader'
import { AppShell } from '@/features/shell/app-shell'
import { ComingSoonPage } from '@/components/ui/coming-soon-page'

// Active pages (route-level code splitting)
const DashboardPage = lazy(() => import('@/features/dashboard/dashboard-page'))
const HunterPage = lazy(() => import('@/features/hunter/hunter-page'))
const HunterJobsPage = lazy(() => import('@/features/hunter/hunter-jobs-page'))
const LeadsPage = lazy(() => import('@/features/leads/leads-page'))
const LeadDetailPage = lazy(() => import('@/features/leads/lead-detail-page'))
const SegmentsPage = lazy(() => import('@/features/segments/segments-page'))
const SettingsPage = lazy(() => import('@/features/settings/settings-page'))
const AuditPage = lazy(() => import('@/features/audit/audit-page'))

function Lazy({ children }: { children: ReactNode }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>
}

export const router = createBrowserRouter([
  // Login disabled: redirect legacy auth paths straight to Dashboard
  { path: '/login', element: <Navigate to="/app/dashboard" replace /> },
  { path: '/register', element: <Navigate to="/app/dashboard" replace /> },
  { path: '/forgot-password', element: <Navigate to="/app/dashboard" replace /> },

  // Main application shell (direct access, no login wall)
  {
    path: '/app',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/app/dashboard" replace /> },
      { path: 'dashboard', element: <Lazy><DashboardPage /></Lazy> },
      { path: 'hunter', element: <Lazy><HunterPage /></Lazy> },
      { path: 'hunter/jobs', element: <Lazy><HunterJobsPage /></Lazy> },
      { path: 'leads', element: <Lazy><LeadsPage /></Lazy> },
      { path: 'leads/:id', element: <Lazy><LeadDetailPage /></Lazy> },
      { path: 'segments', element: <Lazy><SegmentsPage /></Lazy> },
      { path: 'settings', element: <Lazy><SettingsPage /></Lazy> },
      { path: 'audit', element: <Lazy><AuditPage /></Lazy> },

      // Features without backend endpoints yet -> unified "Em breve" placeholder
      { path: 'campaigns/*', element: <ComingSoonPage feature="campaigns" /> },
      { path: 'campaigns', element: <ComingSoonPage feature="campaigns" /> },
      { path: 'calendar', element: <ComingSoonPage feature="calendar" /> },
      { path: 'inbox', element: <ComingSoonPage feature="inbox" /> },
      { path: 'whatsapp/*', element: <ComingSoonPage feature="whatsapp" /> },
      { path: 'whatsapp', element: <ComingSoonPage feature="whatsapp" /> },
      { path: 'integrations', element: <ComingSoonPage feature="integrations" /> },
      { path: 'workspaces', element: <ComingSoonPage feature="workspaces" /> },
    ],
  },

  { path: '/', element: <Navigate to="/app/dashboard" replace /> },

  {
    path: '*',
    element: (
      <div className="flex flex-col items-center justify-center h-screen gap-4">
        <p className="text-4xl font-bold text-text-muted">404</p>
        <p className="text-text-muted text-sm">Página não encontrada</p>
        <a href="/app/dashboard" className="btn btn-primary btn-md">Ir ao Dashboard</a>
      </div>
    ),
  },
])
