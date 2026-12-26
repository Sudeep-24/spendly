'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Plus,
  RotateCcw,
  Settings,
  Sun,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { SpendlyLogo } from '@/components/brand/spendly-logo';
import { useFinance } from '@/components/providers/finance-provider';
import { useTheme } from '@/components/providers/theme-provider';
import { TransactionModal } from '@/components/transactions/transaction-modal';
import { Button } from '@/components/ui/button';
import { DATE_RANGE_OPTIONS, formatGreeting } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { DateRangePreset } from '@/types/finance';

const SIDEBAR_LINKS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { href: '/budgets', label: 'Budgets', icon: Wallet },
  { href: '/goals', label: 'Savings Goals', icon: Target },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/reports', label: 'Reports', icon: FileText },
  { href: '/settings', label: 'Settings', icon: Settings },
];

interface AppShellProps {
  title?: string;
  subtitle?: string;
  showDateRange?: boolean;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({
  title,
  subtitle,
  showDateRange = false,
  headerActions,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, toggleTheme } = useTheme();
  const {
    profile,
    isDemo,
    schemaMissing,
    dateRange,
    setDateRange,
    resetDemoData,
    signOut,
  } = useFinance();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const initials = (profile.display_name || 'SP')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const formattedToday = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div
        className={cn(
          'flex items-center h-16 px-4 border-b border-[var(--border-subtle)] shrink-0',
          collapsed && !isMobile ? 'justify-center px-2' : 'justify-between'
        )}
      >
        <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
          <SpendlyLogo collapsed={collapsed && !isMobile} />
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--fg-muted)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cn(
              'h-7 w-7 rounded-lg flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer',
              collapsed && 'hidden'
            )}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {collapsed && !isMobile && (
        <div className="flex justify-center pt-3">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            className="h-8 w-8 rounded-xl flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {SIDEBAR_LINKS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              title={collapsed && !isMobile ? item.label : undefined}
              className={cn(
                'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
                collapsed && !isMobile && 'justify-center px-2',
                active
                  ? 'bg-emerald-500/12 text-emerald-500 border border-emerald-500/20'
                  : 'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] hover:bg-[var(--bg-elevated)] border border-transparent'
              )}
            >
              <Icon
                className={cn(
                  'h-[18px] w-[18px] shrink-0 transition-colors',
                  active
                    ? 'text-emerald-500'
                    : 'text-[var(--fg-muted)] group-hover:text-[var(--fg-primary)]'
                )}
              />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Profile & Theme Controls */}
      <div className="p-3 border-t border-[var(--border-subtle)] space-y-2 shrink-0">
        {(!collapsed || isMobile) && isDemo && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-500">
                Demo Mode
              </span>
              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] cursor-pointer"
                title="Reset sample demo data"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>
            <p className="text-[11px] text-[var(--fg-muted)] mt-1 leading-snug">
              Fictional data stored locally. Sign in to sync with Supabase.
            </p>
            <Link
              href="/auth/login"
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 h-8 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-semibold transition-colors"
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign In / Create Account
            </Link>
          </div>
        )}

        <div
          className={cn(
            'flex items-center gap-2.5 rounded-xl bg-[var(--bg-elevated)] p-2',
            collapsed && !isMobile && 'flex-col gap-2'
          )}
        >
          <div className="h-9 w-9 rounded-xl bg-emerald-500/15 text-emerald-500 font-semibold text-xs flex items-center justify-center shrink-0">
            {initials}
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[var(--fg-primary)] truncate">
                {profile.display_name}
              </p>
              <p className="text-[11px] text-[var(--fg-muted)] truncate">
                {isDemo ? 'Demo Workspace' : profile.email || 'Signed in'}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer shrink-0"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--fg-primary)]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'no-print hidden lg:flex flex-col sticky top-0 h-screen bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] transition-all duration-200 shrink-0',
          collapsed ? 'w-[76px]' : 'w-[252px]'
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] h-full bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 h-16 px-4 sm:px-6 flex items-center justify-between gap-3 bg-[var(--bg-canvas)]/88 backdrop-blur-md border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden h-9 w-9 rounded-xl flex items-center justify-center border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--fg-primary)] cursor-pointer shrink-0"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold tracking-tight text-[var(--fg-primary)] truncate">
                {title ?? formatGreeting(profile.display_name)}
              </h1>
              <p className="hidden sm:block text-xs text-[var(--fg-muted)] truncate">
                {subtitle ?? `${formattedToday} · ${isDemo ? 'Demo mode active' : 'Synced with Supabase'}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {showDateRange && (
              <div className="hidden md:flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <Calendar className="h-3.5 w-3.5 text-[var(--fg-muted)] shrink-0" />
                <select
                  aria-label="Date range"
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value as DateRangePreset)}
                  className="bg-transparent text-xs font-medium text-[var(--fg-primary)] focus:outline-none cursor-pointer"
                >
                  {DATE_RANGE_OPTIONS.map((opt) => (
                    <option
                      key={opt.value}
                      value={opt.value}
                      className="bg-[var(--bg-surface)] text-[var(--fg-primary)]"
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {headerActions}

            <Button size="sm" onClick={() => setTxModalOpen(true)} className="h-9 px-3.5 rounded-xl">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Add Transaction</span>
            </Button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="hidden sm:flex h-9 w-9 rounded-xl items-center justify-center bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((o) => !o)}
                aria-label="User profile menu"
                className="h-9 w-9 rounded-xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-500 text-xs font-semibold flex items-center justify-center cursor-pointer hover:bg-emerald-500/25 transition-colors"
              >
                {initials}
              </button>
              {profileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setProfileMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl p-1.5 z-50">
                    <div className="px-3 py-2 border-b border-[var(--border-subtle)] mb-1">
                      <p className="text-sm font-medium text-[var(--fg-primary)] truncate">
                        {profile.display_name}
                      </p>
                      <p className="text-xs text-[var(--fg-muted)] truncate">
                        {isDemo ? 'Demo mode (local data)' : profile.email}
                      </p>
                    </div>
                    <Link
                      href="/settings"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] hover:bg-[var(--bg-elevated)]"
                    >
                      <Settings className="h-4 w-4" />
                      Settings
                    </Link>
                    {isDemo ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            resetDemoData();
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                        >
                          <RotateCcw className="h-4 w-4" />
                          Reset Demo Data
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            router.push('/auth/login');
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-emerald-500 hover:bg-emerald-500/10 cursor-pointer font-medium"
                        >
                          <LogIn className="h-4 w-4" />
                          Sign In / Sign Up
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={async () => {
                          setProfileMenuOpen(false);
                          await signOut();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-red-500 hover:bg-red-500/10 cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Schema missing warning if user signed in before running SQL migration */}
        {schemaMissing && !isDemo && (
          <div className="no-print mx-4 sm:mx-6 mt-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-[var(--fg-primary)]">
              <p className="font-semibold text-amber-500">
                Supabase database tables are not applied yet
              </p>
              <p className="text-[var(--fg-secondary)] mt-0.5">
                Run <code className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-xs">supabase/migrations/0001_initial_schema.sql</code> in your Supabase SQL Editor, then refresh this page. You can also explore Demo Mode while setting up.
              </p>
            </div>
          </div>
        )}

        {/* Mobile date range selector */}
        {showDateRange && (
          <div className="no-print md:hidden px-4 pt-3">
            <div className="flex items-center gap-2 h-9 px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] w-fit">
              <Calendar className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
              <select
                aria-label="Date range mobile"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as DateRangePreset)}
                className="bg-transparent text-xs font-medium text-[var(--fg-primary)] focus:outline-none"
              >
                {DATE_RANGE_OPTIONS.map((opt) => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    className="bg-[var(--bg-surface)] text-[var(--fg-primary)]"
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Page Content */}
        <main className="flex-1 px-4 sm:px-6 py-5 sm:py-6 max-w-[1480px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Global Add Transaction Modal */}
      <TransactionModal open={txModalOpen} onClose={() => setTxModalOpen(false)} />
    </div>
  );
}
