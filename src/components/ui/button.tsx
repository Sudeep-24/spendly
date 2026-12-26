import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap active:scale-[0.99]',
          variant === 'primary' &&
            'bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-semibold shadow-sm',
          variant === 'secondary' &&
            'bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] text-[var(--fg-primary)] border border-[var(--border-subtle)]',
          variant === 'outline' &&
            'bg-transparent hover:bg-[var(--bg-elevated)] text-[var(--fg-primary)] border border-[var(--border-strong)]',
          variant === 'ghost' &&
            'bg-transparent hover:bg-[var(--bg-elevated)] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]',
          variant === 'danger' &&
            'bg-red-500/12 hover:bg-red-500/20 text-red-500 border border-red-500/25',
          size === 'sm' && 'h-8 px-3 text-xs rounded-xl',
          size === 'md' && 'h-10 px-4 text-sm rounded-xl',
          size === 'lg' && 'h-11 px-5 text-sm rounded-xl',
          size === 'icon' && 'h-9 w-9 rounded-xl',
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
