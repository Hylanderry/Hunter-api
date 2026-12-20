import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Maximize2, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;

interface ExpandableTextareaProps {
  label: string;
  labelHint?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  className?: string;
}

/**
 * Caixa de texto fixa (sem resize nativo que quebra o layout) com botão "Expandir"
 * que abre um popup glassmorphism amplo e rolável para edição confortável.
 */
export function ExpandableTextarea({
  label,
  labelHint,
  value,
  onChange,
  placeholder,
  rows = 3,
  className,
}: ExpandableTextareaProps) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded]);

  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {label}
          {labelHint && <span className="font-normal text-muted-foreground/75"> {labelHint}</span>}
        </span>
        <button
          type="button"
          onClick={() => setExpanded(true)}
          title={`Expandir ${label}`}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-secondary/70 hover:text-foreground transition-colors"
        >
          <Maximize2 className="h-3 w-3" />
          <span>Expandir</span>
        </button>
      </div>

      <div className="relative">
        <textarea
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full resize-none overflow-y-auto rounded-md border border-border bg-background/85 p-3 text-xs leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:border-foreground/35 focus:outline-none"
        />
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {expanded && (
              <motion.div
                key={`expandable-textarea-${label}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: EASE }}
                className="fixed inset-0 z-[60] flex items-center justify-center p-4"
                role="dialog"
                aria-modal="true"
                aria-label={label}
              >
                <div
                  onClick={() => setExpanded(false)}
                  className="fixed inset-0 bg-black/50 backdrop-blur-[3px]"
                />

                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.97 }}
                  transition={{ duration: 0.22, ease: EASE }}
                  className="relative z-10 w-[min(94vw,680px)] surface-3 overflow-hidden flex flex-col max-h-[86vh]"
                >
                  <div className="shrink-0 flex items-center justify-between gap-4 border-b border-border px-6 py-4">
                    <div className="space-y-0.5">
                      <h2 className="text-[15px] font-semibold tracking-tight text-foreground">{label}</h2>
                      <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                        {value.length.toLocaleString('pt-BR')} caracteres
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpanded(false)}
                      aria-label="Fechar editor expandido"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-secondary/75 text-muted-foreground hover:border-foreground/25 hover:text-foreground transition-colors"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex-1 p-5 overflow-hidden flex flex-col">
                    <textarea
                      autoFocus
                      value={value}
                      onChange={(e) => onChange(e.target.value)}
                      placeholder={placeholder}
                      className="w-full flex-1 min-h-[42vh] max-h-[58vh] resize-none overflow-y-auto rounded-md border border-border bg-background/90 p-4 text-[13px] leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:border-foreground/35 focus:outline-none"
                    />
                  </div>

                  <div className="shrink-0 flex items-center justify-end border-t border-border bg-secondary/35 px-6 py-3.5">
                    <button
                      type="button"
                      onClick={() => setExpanded(false)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground btn-primary-depth btn-tactile hover:opacity-90"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Concluir
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
