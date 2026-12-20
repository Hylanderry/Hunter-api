import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Moon, RotateCcw, Sparkles, Sun, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  applyThemeTokens,
  AsciiColorMode,
  AsciiIntensity,
  AsciiPattern,
  BgMode,
  loadSavedTheme,
  resetThemeTokens,
  THEME_CHANGE_EVENT,
  THEME_PRESETS,
  ThemeTokens,
} from '@/lib/themeEngine';
import { cn } from '@/lib/utils';

interface ThemeStudioModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onThemeApplied?: (tokens: ThemeTokens) => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Modal de Aparência + Painel ASCII acoplado:
 * - Toggle direto Preto / Branco (sem blocos longos de texto)
 * - Mesma largura exata nos dois cartões em telas menores + rolagem segura (sem cortar topo/base)
 * - Alinhamento exato pela base no desktop (md:items-stretch) e transição suave sem piscar
 */
export function ThemeStudioModal({ open, onOpenChange, onThemeApplied }: ThemeStudioModalProps) {
  const [tokens, setTokens] = useState<ThemeTokens>(() => loadSavedTheme());
  const [asciiOpen, setAsciiOpen] = useState(false);

  useEffect(() => {
    if (open) setTokens(loadSavedTheme());
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (asciiOpen) setAsciiOpen(false);
        else onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, asciiOpen, onOpenChange]);

  const applyPartial = (patch: Partial<ThemeTokens>) => {
    const applied = applyThemeTokens({ ...tokens, ...patch }, true);
    setTokens(applied);
    onThemeApplied?.(applied);
  };

  const selectPreset = (preset: ThemeTokens) => {
    const applied = applyThemeTokens(
      {
        ...preset,
        bgMode: tokens.bgMode,
        asciiEnabled: tokens.asciiEnabled,
        asciiPattern: tokens.asciiPattern,
        asciiColorMode: tokens.asciiColorMode,
        asciiIntensity: tokens.asciiIntensity,
        asciiMotion: tokens.asciiMotion,
        asciiInteractive: tokens.asciiInteractive,
      },
      true
    );
    setTokens(applied);
    onThemeApplied?.(applied);
  };

  const handleReset = () => {
    const def = resetThemeTokens();
    setTokens(def);
    onThemeApplied?.(def);
    toast.success('Padrão restaurado.');
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence onExitComplete={() => setAsciiOpen(false)}>
      {open && (
        <motion.div
          key="theme-modal-root"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Aparência"
        >
          <div
            onClick={() => onOpenChange(false)}
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
          />

          {/* Container com rolagem segura em telas menores (shrink-0 nos filhos evita esmagar a base) */}
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.24, ease: EASE }}
            className="relative z-10 max-h-[92vh] max-w-[calc(100vw-2rem)] overflow-y-auto py-2 px-0.5 flex flex-col items-center md:flex-row md:items-stretch md:overflow-visible"
          >
            {/* Cartão Principal: Aparência (mesma largura exata do irmão ASCII) */}
            <div className="w-[min(90vw,360px)] shrink-0 surface-3 overflow-hidden flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
                  <div className="space-y-0.5">
                    <h2 className="text-[15px] font-semibold tracking-tight text-foreground">Aparência</h2>
                    <p className="text-[12px] text-muted-foreground">Tema e acabamento do fundo.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenChange(false)}
                    aria-label="Fechar janela"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-secondary/75 text-muted-foreground hover:border-foreground/25 hover:text-foreground transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="px-5 py-4 space-y-4">
                  {/* Toggle direto Preto / Branco (sem teoria) */}
                  <div className="space-y-1.5">
                    <span className="text-[11.5px] font-medium text-muted-foreground">Paleta do sistema</span>
                    <div className="surface-inset grid grid-cols-2 gap-1 p-1">
                      {THEME_PRESETS.map((preset) => {
                        const active = tokens.id === preset.id;
                        const isLight = preset.id === 'light';
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => selectPreset(preset)}
                            className={cn(
                              'inline-flex h-9 items-center justify-center gap-2 rounded text-xs font-medium transition-colors',
                              active
                                ? 'bg-secondary text-foreground shadow-sm border border-foreground/20'
                                : 'bg-transparent text-muted-foreground hover:text-foreground border border-transparent'
                            )}
                          >
                            {isLight ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                            <span>{isLight ? 'Branco' : 'Preto'}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Base do fundo (com explicação curta) */}
                  <div className="space-y-1.5">
                    <div className="space-y-0.5">
                      <span className="text-[11.5px] font-medium text-muted-foreground">Base do fundo</span>
                      <p className="text-[11px] text-muted-foreground/80">
                        Sólido puro ou gradiente sutil nas bordas para destacar o vidro.
                      </p>
                    </div>
                    <div className="surface-inset grid grid-cols-2 gap-1 p-1">
                      {(
                        [
                          { id: 'solid', label: 'Sólido' },
                          { id: 'gradient', label: 'Gradiente' },
                        ] as { id: BgMode; label: string }[]
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => applyPartial({ bgMode: m.id })}
                          className={cn(
                            'h-8 rounded text-xs font-medium transition-colors',
                            tokens.bgMode === m.id
                              ? 'bg-secondary text-foreground shadow-sm border border-foreground/20'
                              : 'text-muted-foreground hover:text-foreground border border-transparent'
                          )}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Gatilho para abrir/recolher o painel ASCII acoplado */}
                  <div className="border-t border-border pt-4">
                    <button
                      type="button"
                      onClick={() => setAsciiOpen((v) => !v)}
                      className={cn(
                        'group flex w-full items-center justify-between rounded-md border px-3.5 py-2.5 text-left transition-colors',
                        asciiOpen
                          ? 'border-foreground bg-secondary'
                          : 'border-border bg-secondary/45 hover:border-foreground/30 hover:bg-secondary/75'
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <Sparkles className="h-4 w-4 text-foreground shrink-0" />
                        <div>
                          <p className="text-xs font-semibold text-foreground">Personalizar ASCII</p>
                          <p className="text-[11px] text-muted-foreground">
                            {tokens.asciiEnabled
                              ? `${tokens.asciiColorMode === 'rainbow' ? 'Rainbow' : 'Monocromo'} · ${
                                  tokens.asciiMotion ? 'Movimento' : 'Parado'
                                }`
                              : 'Desligado'}
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className={cn(
                          'h-4 w-4 text-muted-foreground group-hover:text-foreground transition-transform duration-200',
                          asciiOpen && 'rotate-90 md:rotate-180 text-foreground'
                        )}
                      />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border bg-secondary/35 px-5 py-3.5">
                <button
                  type="button"
                  onClick={handleReset}
                  className="studio-control btn-tactile inline-flex h-8 items-center gap-1.5 px-3 text-xs text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restaurar
                </button>
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="inline-flex h-8 items-center rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground btn-primary-depth btn-tactile hover:opacity-90"
                >
                  Concluir
                </button>
              </div>
            </div>

            {/* Cartão Irmão: Fundo ASCII (shrink-0 garante que nunca corte a base em telas menores) */}
            <div
              aria-hidden={!asciiOpen}
              className={cn(
                'shrink-0 overflow-hidden transition-[max-width,max-height,margin,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
                asciiOpen
                  ? 'max-h-[620px] mt-3 md:mt-0 md:max-h-none md:max-w-[372px] md:ml-3 opacity-100'
                  : 'max-h-0 mt-0 md:max-w-0 md:ml-0 opacity-0 pointer-events-none'
              )}
            >
              <div className="w-[min(90vw,360px)] md:h-full surface-3 overflow-hidden flex flex-col justify-between">
                <div className="flex items-center justify-between border-b border-border px-5 py-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-foreground" />
                    <span className="text-[14px] font-semibold tracking-tight text-foreground">Fundo ASCII</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAsciiOpen(false)}
                    aria-label="Fechar painel ASCII"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-secondary/75 text-muted-foreground hover:border-foreground/25 hover:text-foreground transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex-1 px-5 py-4 space-y-3.5">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => applyPartial({ asciiEnabled: !tokens.asciiEnabled })}
                      className={cn(
                        'rounded-md border px-3 py-2 text-left transition-colors',
                        tokens.asciiEnabled
                          ? 'border-foreground bg-secondary text-foreground'
                          : 'border-border bg-background/60 text-muted-foreground'
                      )}
                    >
                      <p className="text-[10.5px] text-muted-foreground">Efeito</p>
                      <p className="text-xs font-semibold">{tokens.asciiEnabled ? 'Ligado' : 'Desligado'}</p>
                    </button>

                    <button
                      type="button"
                      disabled={!tokens.asciiEnabled}
                      onClick={() => applyPartial({ asciiMotion: !tokens.asciiMotion })}
                      className={cn(
                        'rounded-md border px-3 py-2 text-left transition-colors disabled:opacity-40',
                        tokens.asciiMotion && tokens.asciiEnabled
                          ? 'border-foreground bg-secondary text-foreground'
                          : 'border-border bg-background/60 text-muted-foreground'
                      )}
                    >
                      <p className="text-[10.5px] text-muted-foreground">Movimento</p>
                      <p className="text-xs font-semibold">{tokens.asciiMotion ? 'Constante' : 'Parado'}</p>
                    </button>
                  </div>

                  {/* Cor */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-medium text-muted-foreground">Cor</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'mono', label: 'Monocromo' },
                          { id: 'rainbow', label: 'Rainbow' },
                        ] as { id: AsciiColorMode; label: string }[]
                      ).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          disabled={!tokens.asciiEnabled}
                          onClick={() => applyPartial({ asciiColorMode: c.id })}
                          className={cn(
                            'inline-flex h-8 items-center justify-center gap-1.5 rounded-md border text-xs font-medium transition-colors disabled:opacity-40',
                            tokens.asciiColorMode === c.id && tokens.asciiEnabled
                              ? 'border-foreground bg-secondary text-foreground'
                              : 'border-border bg-background/60 text-muted-foreground hover:text-foreground'
                          )}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={
                              c.id === 'rainbow'
                                ? { background: 'conic-gradient(#ff3b30, #ffcc00, #34c759, #007aff, #af52de, #ff3b30)' }
                                : { backgroundColor: 'currentColor' }
                            }
                          />
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Padrão */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-medium text-muted-foreground">Padrão</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'wave', label: 'Onda' },
                          { id: 'matrix', label: 'Matriz' },
                          { id: 'nebula', label: 'Nebulosa' },
                        ] as { id: AsciiPattern; label: string }[]
                      ).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          disabled={!tokens.asciiEnabled}
                          onClick={() => applyPartial({ asciiPattern: p.id })}
                          className={cn(
                            'h-8 rounded-md border text-xs font-medium transition-colors disabled:opacity-40',
                            tokens.asciiPattern === p.id && tokens.asciiEnabled
                              ? 'border-foreground bg-secondary text-foreground'
                              : 'border-border bg-background/60 text-muted-foreground hover:text-foreground'
                          )}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Intensidade */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-medium text-muted-foreground">Intensidade</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'subtle', label: 'Sutil' },
                          { id: 'medium', label: 'Médio' },
                          { id: 'vivid', label: 'Forte' },
                        ] as { id: AsciiIntensity; label: string }[]
                      ).map((i) => (
                        <button
                          key={i.id}
                          type="button"
                          disabled={!tokens.asciiEnabled}
                          onClick={() => applyPartial({ asciiIntensity: i.id })}
                          className={cn(
                            'h-8 rounded-md border text-xs font-medium transition-colors disabled:opacity-40',
                            tokens.asciiIntensity === i.id && tokens.asciiEnabled
                              ? 'border-foreground bg-secondary text-foreground'
                              : 'border-border bg-background/60 text-muted-foreground hover:text-foreground'
                          )}
                        >
                          {i.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Cursor */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-medium text-muted-foreground">Cursor</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={!tokens.asciiEnabled}
                        onClick={() => applyPartial({ asciiInteractive: true })}
                        className={cn(
                          'h-8 rounded-md border text-xs font-medium transition-colors disabled:opacity-40',
                          tokens.asciiInteractive && tokens.asciiEnabled
                            ? 'border-foreground bg-secondary text-foreground'
                            : 'border-border bg-background/60 text-muted-foreground hover:text-foreground'
                        )}
                      >
                        Interativo
                      </button>
                      <button
                        type="button"
                        disabled={!tokens.asciiEnabled}
                        onClick={() => applyPartial({ asciiInteractive: false })}
                        className={cn(
                          'h-8 rounded-md border text-xs font-medium transition-colors disabled:opacity-40',
                          !tokens.asciiInteractive && tokens.asciiEnabled
                            ? 'border-foreground bg-secondary text-foreground'
                            : 'border-border bg-background/60 text-muted-foreground hover:text-foreground'
                        )}
                      >
                        Sem reação
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export function ThemeQuickTrigger({ onClick }: { onClick: () => void }) {
  const [current, setCurrent] = useState<ThemeTokens>(() => loadSavedTheme());

  useEffect(() => {
    const onThemeChange = (ev: Event) => {
      const detail = (ev as CustomEvent<ThemeTokens>).detail;
      setCurrent(detail ?? loadSavedTheme());
    };
    const onStorage = () => setCurrent(loadSavedTheme());
    window.addEventListener(THEME_CHANGE_EVENT, onThemeChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, onThemeChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-8 items-center gap-2 rounded-md border border-border bg-secondary/75 px-3 text-xs font-medium text-foreground hover:border-foreground/25 transition-colors"
      title="Aparência e ASCII"
    >
      {current.id === 'light' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
      <span className="hidden sm:inline">Aparência</span>
    </button>
  );
}
