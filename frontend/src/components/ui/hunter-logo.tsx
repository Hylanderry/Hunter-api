import { cn } from '@/lib/utils'

interface HunterLogoProps {
  size?: number
  showText?: boolean
  className?: string
}

export function HunterLogo({ size = 28, showText = true, className }: HunterLogoProps) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="hunterLogoBg" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E3A8A" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <linearGradient id="hunterLogoAccent" x1="8" y1="8" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
        </defs>
        <rect
          width="40"
          height="40"
          rx="10"
          fill="url(#hunterLogoBg)"
          stroke="#3B82F6"
          strokeOpacity="0.4"
          strokeWidth="1.2"
        />
        <circle
          cx="20"
          cy="20"
          r="11"
          stroke="url(#hunterLogoAccent)"
          strokeWidth="2.2"
          strokeDasharray="48 10"
        />
        <circle cx="20" cy="20" r="5" stroke="#93C5FD" strokeWidth="1.8" />
        <circle cx="20" cy="20" r="2" fill="#60A5FA" />
        <line x1="20" y1="5" x2="20" y2="11" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" />
        <line x1="20" y1="29" x2="20" y2="35" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" />
        <line x1="5" y1="20" x2="11" y2="20" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" />
        <line x1="29" y1="20" x2="35" y2="20" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" />
      </svg>

      {showText && (
        <div className="flex flex-col leading-none min-w-0">
          <span className="font-bold text-sm tracking-tight text-text truncate">Hunter</span>
          <span className="text-[10px] font-medium text-primary/80 tracking-wider uppercase truncate">
            B2B Intelligence
          </span>
        </div>
      )}
    </div>
  )
}
