'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Info,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  RotateCcw,
  Save,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/app-shell';
import { useFinance } from '@/components/providers/finance-provider';
import { useTheme } from '@/components/providers/theme-provider';
import { Button } from '@/components/ui/button';
import { CURRENCIES } from '@/lib/currency';
import { profileSettingsSchema } from '@/lib/validation';
import { cn } from '@/lib/utils';
import type { CurrencyCode, ThemeMode } from '@/types/finance';

export default function SettingsPage() {
  const {
    profile,
    isDemo,
    userEmail,
    supabaseReady,
    updateProfile,
    resetDemoData,
    signOut,
  } = useFinance();
  const { theme: currentTheme, setTheme } = useTheme();

  const [displayName, setDisplayName] = useState(profile.display_name);
  const [currency, setCurrency] = useState<CurrencyCode>(profile.currency);
  const [themePref, setThemePref] = useState<ThemeMode>(currentTheme);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDisplayName(profile.display_name);
    setCurrency(profile.currency);
  }, [profile]);

  useEffect(() => {
    setThemePref(currentTheme);
  }, [currentTheme]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = profileSettingsSchema.safeParse({
      display_name: displayName,
      currency,
      theme: themePref,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Invalid settings.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile(parsed.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Settings"
      subtitle="Manage your profile, currency display preference, theme, and account"
    >
      <div className="max-w-3xl space-y-5">
        <form onSubmit={handleSave} className="surface-card p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[var(--fg-primary)]">
              Profile &amp; Preferences
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              Changes apply immediately across Spendly.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="settings-name"
                className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5"
              >
                Display Name
              </label>
              <input
                id="settings-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="settings-email"
                className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5"
              >
                Email Address
              </label>
              <input
                id="settings-email"
                type="email"
                value={isDemo ? 'demo@spendly.app (Demo Mode)' : userEmail ?? ''}
                disabled
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] text-sm text-[var(--fg-muted)]"
              />
            </div>
          </div>

          {/* Currency */}
          <div>
            <label
              htmlFor="settings-currency"
              className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5"
            >
              Display Currency
            </label>
            <select
              id="settings-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full sm:w-72 h-10 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none"
            >
              {Object.values(CURRENCIES).map((c) => (
                <option key={c.code} value={c.code}>
                  {c.symbol} {c.code} — {c.name}
                </option>
              ))}
            </select>
            <div className="mt-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3 flex items-start gap-2 text-xs text-[var(--fg-muted)]">
              <Info className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <p>
                Default currency is <strong>INR (₹)</strong> with Indian number formatting. Changing the display currency updates only the symbol and locale formatting of existing stored minor-unit amounts — Spendly never fabricates live exchange rates.
              </p>
            </div>
          </div>

          {/* Theme */}
          <div>
            <span className="block text-xs font-medium text-[var(--fg-secondary)] mb-2">
              Appearance
            </span>
            <div className="grid grid-cols-3 gap-2 max-w-md">
              {(
                [
                  { value: 'light', label: 'Light', icon: Sun },
                  { value: 'dark', label: 'Dark', icon: Moon },
                  { value: 'system', label: 'System', icon: Monitor },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = themePref === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setThemePref(opt.value);
                      setTheme(opt.value);
                    }}
                    className={cn(
                      'flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-medium transition-all cursor-pointer',
                      active
                        ? 'border-emerald-500 bg-emerald-500/12 text-emerald-500'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-[var(--border-subtle)]">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Saving…' : 'Save Preferences'}
            </Button>
          </div>
        </form>

        {/* Account & Connection Card */}
        <div className="surface-card p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--fg-primary)]">
                Account &amp; Data Isolation
              </h2>
              <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                Demo data is kept strictly separate from authenticated Supabase user records.
              </p>
            </div>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold shrink-0',
                isDemo
                  ? 'bg-amber-500/12 text-amber-500'
                  : 'bg-emerald-500/12 text-emerald-500'
              )}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {isDemo ? 'Demo Mode' : 'Supabase Auth'}
            </span>
          </div>

          <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-4 text-xs text-[var(--fg-secondary)] space-y-1">
            <p>
              Supabase Configuration:{' '}
              <strong className={supabaseReady ? 'text-emerald-500' : 'text-amber-500'}>
                {supabaseReady ? 'Configured via environment variables' : 'Not configured (Demo Mode active)'}
              </strong>
            </p>
            <p className="text-[var(--fg-muted)]">
              Bank login credentials are never requested, stored, or required. Import statements safely using CSV files or manual entry.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isDemo ? (
              <>
                <Link
                  href="/auth/login"
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-sm font-semibold transition-colors"
                >
                  <LogIn className="h-4 w-4" />
                  Sign In / Create Account
                </Link>
                <Button variant="secondary" onClick={resetDemoData}>
                  <RotateCcw className="h-4 w-4" />
                  Reset Demo Data
                </Button>
              </>
            ) : (
              <Button variant="danger" onClick={signOut}>
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
