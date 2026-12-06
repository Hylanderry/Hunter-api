import { Spinner } from './spinner'

export function PageLoader() {
  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-bg z-50"
      role="status"
      aria-label="Carregando página"
    >
      <div className="flex flex-col items-center gap-3">
        <Spinner size="lg" />
        <p className="text-xs text-text-muted">Carregando…</p>
      </div>
    </div>
  )
}
