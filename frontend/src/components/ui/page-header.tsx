import type { ReactNode } from 'react'

interface PageHeaderProps {
  badge?: string
  badgeColor?: 'primary' | 'success' | 'warning' | 'danger'
  subtitle?: string
  title: string
  description: string
  actions?: ReactNode
}

const badgeStyles: Record<NonNullable<PageHeaderProps['badgeColor']>, string> = {
  primary: 'text-primary bg-primary/10 border-primary/20',
  success: 'text-success bg-success/10 border-success/20',
  warning: 'text-warning bg-warning/10 border-warning/20',
  danger: 'text-danger bg-danger/10 border-danger/20',
}

export function PageHeader({
  badge,
  badgeColor = 'primary',
  subtitle,
  title,
  description,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-6">
      <div className="space-y-1">
        {(badge || subtitle) && (
          <div className="flex items-center gap-2 flex-wrap">
            {badge && (
              <span
                className={`text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${badgeStyles[badgeColor]}`}
              >
                {badge}
              </span>
            )}
            {subtitle && <span className="text-xs text-text-muted">{subtitle}</span>}
          </div>
        )}
        <h1 className="text-2xl font-bold text-text">{title}</h1>
        <p className="text-xs text-text-muted">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  )
}
