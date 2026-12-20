import { cn } from '@/lib/utils';
import { APP_CONFIG } from '@/config/app';

interface HUnitLogoProps {
  collapsed?: boolean;
  className?: string;
}

/**
 * Logo oficial Hunter B2B (padrão geométrico monocromático H-Studio):
 * Mira de precisão minimalista + título de marca.
 */
export function HUnitLogo({ collapsed = false, className }: HUnitLogoProps) {
  return (
    <div className={cn('flex items-center gap-2.5 select-none', className)}>
      <div
        className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] border border-border bg-card shadow-sm"
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="h-[20px] w-[20px]" fill="none">
          <circle cx="16" cy="16" r="9.5" stroke="currentColor" strokeWidth="2.1" className="text-foreground" />
          <circle cx="16" cy="16" r="3" fill="currentColor" className="text-foreground" />
          <path d="M16 3.5V7.5M16 24.5V28.5M3.5 16H7.5M24.5 16H28.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" className="text-foreground/85" />
        </svg>
      </div>

      {!collapsed && (
        <span className="text-[14.5px] font-semibold tracking-[-0.025em] text-foreground truncate">
          {APP_CONFIG.brandTitle}
        </span>
      )}
    </div>
  );
}

/**
 * Marca d'água discreta de versão fixa no canto inferior direito de todas as páginas.
 */
export function VersionWatermark() {
  return (
    <div
      aria-hidden="true"
      className="hidden md:block fixed bottom-3 right-4 z-30 pointer-events-none select-none font-mono text-[11px] tracking-[0.02em] text-foreground/25"
    >
      {APP_CONFIG.watermark}
    </div>
  );
}
