'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BarChart3,
  FileSpreadsheet,
  Lock,
  Moon,
  PiggyBank,
  ShieldCheck,
  Sun,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { SpendlyLogo } from '@/components/brand/spendly-logo';
import { useFinance } from '@/components/providers/finance-provider';
import { useTheme } from '@/components/providers/theme-provider';
import { Button } from '@/components/ui/button';

export default function LandingPage() {
  const router = useRouter();
  const { enterDemoMode, mode } = useFinance();
  const { resolvedTheme, toggleTheme } = useTheme();

  const handleExploreDemo = () => {
    if (mode !== 'auth') {
      enterDemoMode();
    }
    router.push('/dashboard');
  };

  const features = [
    {
      icon: Wallet,
      title: 'Exact Monetary Precision',
      description: 'Every rupee and paisa is stored as integer minor units — zero floating-point drift.',
    },
    {
      icon: TrendingUp,
      title: 'Budgets & Warnings',
      description: 'Set monthly category limits and spot normal, approaching, or over-budget spending instantly.',
    },
    {
      icon: PiggyBank,
      title: 'Isolated Savings Goals',
      description: 'Track contributions toward goals without distorting your monthly income or expense totals.',
    },
    {
      icon: FileSpreadsheet,
      title: 'Smart CSV Import & Export',
      description: 'Preview, map headers, catch invalid rows, detect duplicates, and export print-ready reports.',
    },
    {
      icon: BarChart3,
      title: 'Data-Backed Analytics',
      description: 'Weekly, monthly, and yearly cash flow charts with insights strictly grounded in real records.',
    },
    {
      icon: ShieldCheck,
      title: 'Supabase Auth & RLS',
      description: 'Per-user PostgreSQL Row Level Security keeps every account isolated — no bank passwords ever.',
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--fg-primary)] flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/88 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <SpendlyLogo />
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="h-9 w-9 rounded-xl flex items-center justify-center border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] cursor-pointer"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              href="/auth/login"
              className="hidden sm:inline-flex items-center h-9 px-3.5 rounded-xl text-sm font-medium text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
            >
              Sign In
            </Link>
            <Button size="sm" onClick={handleExploreDemo}>
              Explore Demo
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-16 sm:pt-20 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/12 border border-emerald-500/25 px-3 py-1 text-xs font-medium text-emerald-500">
                <Lock className="h-3.5 w-3.5" />
                Zero bank logins · Privacy-first · ₹0 stack
              </div>
              <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-[var(--fg-primary)]">
                Take quiet, clear control of your personal finances.
              </h1>
              <p className="text-base sm:text-lg text-[var(--fg-secondary)] leading-relaxed max-w-xl">
                Spendly brings income, expenses, monthly budgets, savings goals, CSV statement imports, and cash flow analytics together in one fast, accurate dashboard.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button size="lg" onClick={handleExploreDemo}>
                  Explore Demo
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Link
                  href="/auth/signup"
                  className="inline-flex items-center justify-center h-11 px-5 rounded-xl text-sm font-medium border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-[var(--fg-primary)] transition-colors"
                >
                  Create Free Account
                </Link>
              </div>
              <p className="text-xs text-[var(--fg-muted)]">
                Demo mode runs locally with 6 months of realistic INR data. No sign-up required to explore.
              </p>
            </div>

            {/* Bento Preview Graphic */}
            <div className="lg:col-span-6">
              <div className="hero-balance-card rounded-[24px] p-6 shadow-2xl space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-slate-400">Net Balance</p>
                    <p className="text-3xl sm:text-4xl font-semibold tabular-nums mt-1">
                      ₹3,42,850<span className="text-xl text-slate-400 font-normal">.25</span>
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/25 px-3 py-1 text-xs font-semibold">
                    ▲ 38.4% saved
                  </span>
                </div>

                {/* Stylized mini bars */}
                <div className="grid grid-cols-6 gap-2 items-end h-24 pt-2">
                  {[58, 72, 64, 88, 76, 94].map((h, i) => (
                    <div key={i} className="flex flex-col items-center gap-1.5 h-full justify-end">
                      <div
                        className="w-full rounded-t-lg bg-emerald-500/80"
                        style={{ height: `${h}%` }}
                      />
                      <span className="text-[10px] text-slate-400">
                        {['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i]}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10">
                  <div className="rounded-xl bg-white/[0.06] p-3">
                    <p className="text-[11px] text-slate-400">Monthly Income</p>
                    <p className="text-lg font-semibold tabular-nums text-emerald-400 mt-0.5">
                      ₹1,16,500.00
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/[0.06] p-3">
                    <p className="text-[11px] text-slate-400">Monthly Expenses</p>
                    <p className="text-lg font-semibold tabular-nums text-slate-100 mt-0.5">
                      ₹52,777.25
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Grid */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="surface-card p-5 space-y-2.5">
                  <span className="h-9 w-9 rounded-xl bg-emerald-500/12 text-emerald-500 flex items-center justify-center">
                    <Icon className="h-4 w-4" />
                  </span>
                  <h2 className="text-sm font-semibold text-[var(--fg-primary)]">{f.title}</h2>
                  <p className="text-xs leading-relaxed text-[var(--fg-muted)]">{f.description}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-subtle)] py-6 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--fg-muted)]">
          <span>© {new Date().getFullYear()} Spendly. Built with Next.js, Tailwind CSS, Recharts &amp; Supabase Free Tier.</span>
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="hover:text-[var(--fg-primary)]">Dashboard</Link>
            <Link href="/auth/login" className="hover:text-[var(--fg-primary)]">Sign In</Link>
            <Link href="/auth/signup" className="hover:text-[var(--fg-primary)]">Sign Up</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
