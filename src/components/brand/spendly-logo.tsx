import { cn } from '@/lib/utils';

interface SpendlyLogoProps {
  collapsed?: boolean;
  className?: string;
}

export function SpendlyLogo({ collapsed = false, className }: SpendlyLogoProps) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width="34"
        height="34"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="16" fill="#0B1117" />
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="14"
          stroke="#10B981"
          strokeOpacity="0.32"
          strokeWidth="2"
        />
        <path
          d="M18 42L27.5 32L35 38L46.5 22"
          stroke="#10B981"
          strokeWidth="4.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="46.5" cy="22" r="4.5" fill="#34D399" />
        <path
          d="M18 22H28"
          stroke="#E2E8F0"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeOpacity="0.72"
        />
      </svg>
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span className="text-[17px] font-semibold tracking-tight text-[var(--fg-primary)]">
            Spendly
          </span>
          <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-emerald-500 mt-0.5">
            Finance
          </span>
        </div>
      )}
    </div>
  );
}
