import { Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AsciiBackground } from '@/components/background/AsciiBackground';
import { VersionWatermark } from '@/components/brand/HUnitLogo';
import { StudioShell } from '@/components/layout/StudioShell';
import { CenteredLoader, PageSkeleton, PageSkeletonVariant } from '@/components/common/LoadingSkeleton';
import { ThemeStudioModal } from '@/components/theme/ThemeStudioModal';
import { prismaQueryClient } from '@/lib/queryClient';
import { LazyPages } from '@/lib/routePrefetch';
import { applyThemeTokens, loadSavedTheme } from '@/lib/themeEngine';
import { useStudioUIStore } from '@/stores/studioStore';

const {
  InicioPage,
  PainelPage,
  ProspeccaoPage,
  JobsFilaPage,
  LeadsPage,
  GmailPage,
  FollowUpPage,
  AgentesIaPage,
  SegmentosPage,
  AuditoriaPage,
  DocumentacaoPage,
  AjudaPage,
  ConfiguracoesPage,
} = LazyPages;

const ScopedPage = ({
  children,
  skeleton = 'split',
}: {
  children: React.ReactNode;
  skeleton?: PageSkeletonVariant;
}) => (
  <StudioShell>
    <Suspense fallback={<PageSkeleton variant={skeleton} />}>{children}</Suspense>
  </StudioShell>
);

function RuntimeOrchestrator() {
  const { pathname } = useLocation();
  const themeModalOpen = useStudioUIStore((s) => s.themeModalOpen);
  const setThemeModalOpen = useStudioUIStore((s) => s.setThemeModalOpen);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    applyThemeTokens(loadSavedTheme(), false);
  }, []);

  return (
    <>
      <AsciiBackground />
      <VersionWatermark />
      <ThemeStudioModal open={themeModalOpen} onOpenChange={setThemeModalOpen} />
    </>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={prismaQueryClient}>
      <MotionConfig reducedMotion="never">
        <TooltipProvider delayDuration={200}>
          <Sonner position="bottom-right" theme="dark" closeButton />
          <BrowserRouter>
            <RuntimeOrchestrator />
            <Routes>
              <Route path="/" element={<Navigate to="/inicio" replace />} />
              <Route
                path="/inicio"
                element={
                  <Suspense
                    fallback={
                      <div className="min-h-screen flex items-center justify-center">
                        <CenteredLoader message="Carregando campanhas..." />
                      </div>
                    }
                  >
                    <InicioPage />
                  </Suspense>
                }
              />
              <Route
                path="/painel"
                element={
                  <ScopedPage skeleton="dashboard">
                    <PainelPage />
                  </ScopedPage>
                }
              />
              <Route
                path="/prospeccao"
                element={
                  <ScopedPage skeleton="split">
                    <ProspeccaoPage />
                  </ScopedPage>
                }
              />
              <Route
                path="/jobs"
                element={
                  <ScopedPage skeleton="pipeline">
                    <JobsFilaPage />
                  </ScopedPage>
                }
              />
              <Route
                path="/leads"
                element={
                  <ScopedPage skeleton="split">
                    <LeadsPage />
                  </ScopedPage>
                }
              />
              <Route
                path="/gmail"
                element={
                  <ScopedPage skeleton="split">
                    <GmailPage />
                  </ScopedPage>
                }
              />
              <Route
                path="/followup"
                element={
                  <ScopedPage skeleton="grid">
                    <FollowUpPage />
                  </ScopedPage>
                }
              />
              <Route
                path="/ia"
                element={
                  <ScopedPage skeleton="grid">
                    <AgentesIaPage />
                  </ScopedPage>
                }
              />
              <Route
                path="/segmentos"
                element={
                  <ScopedPage skeleton="grid">
                    <SegmentosPage />
                  </ScopedPage>
                }
              />
              <Route
                path="/auditoria"
                element={
                  <ScopedPage skeleton="simple">
                    <AuditoriaPage />
                  </ScopedPage>
                }
              />
              <Route
                path="/documentacao"
                element={
                  <ScopedPage skeleton="grid">
                    <DocumentacaoPage />
                  </ScopedPage>
                }
              />
              <Route
                path="/ajuda"
                element={
                  <ScopedPage skeleton="split">
                    <AjudaPage />
                  </ScopedPage>
                }
              />
              <Route
                path="/configuracoes"
                element={
                  <ScopedPage skeleton="split">
                    <ConfiguracoesPage />
                  </ScopedPage>
                }
              />
              <Route path="*" element={<Navigate to="/inicio" replace />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </MotionConfig>
    </QueryClientProvider>
  );
}
