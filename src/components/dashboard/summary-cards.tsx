'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  EyeOff,
  PiggyBank,
  TrendingDown,
  TrendingUp,
  Upload,
  Wallet,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useFinance } from '@/components/providers/finance-provider';
import { CURRENCIES, formatCurrency, splitCurrencyParts } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type { DashboardSummary, TransactionType } from '@/types/finance';

interface SummaryCardsProps {
  summary: DashboardSummary;
  rangeLabel: string;
  onQuickAdd: (type: TransactionType) => void;
}

function DeltaBadge({
  pct,
  invertGood = false,
  hasPrior,
}: {
  pct: number | null;
  invertGood?: boolean;
  hasPrior: boolean;
}) {
  if (!hasPrior || pct === null) {
    return (
      <span className="inline-flex w-fit self-start items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium bg-[var(--bg-elevated)] text-[var(--fg-muted)] border border-[var(--border-subtle)]">
        No prior period data
      </span>
    );
  }

  const isPositive = pct >= 0;
  const isGood = invertGood ? !isPositive : isPositive;

  return (
    <span
      className={cn(
        'inline-flex w-fit self-start items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums',
        isGood
          ? 'bg-emerald-500/12 text-emerald-500'
          : 'bg-red-500/12 text-red-500'
      )}
    >
      {isPositive ? (
        <TrendingUp className="h-3 w-3" />
      ) : (
        <TrendingDown className="h-3 w-3" />
      )}
      {isPositive ? '+' : ''}
      {pct}% vs prev
    </span>
  );
}

export function SummaryCards({ summary, rangeLabel, onQuickAdd }: SummaryCardsProps) {
  const { currency } = useFinance();
  const [hidden, setHidden] = useState(false);

  const balanceParts = splitCurrencyParts(summary.totalBalanceMinor, currency);
  const sparkData = summary.sparkline.map((s) => ({
    label: s.label,
    value: Math.max(0, Math.round(s.balanceMinor / 100)),
  }));

  // Ratio bar calculations for Net Savings card (Income vs Expenses share summing to 100%)
  const totalVolume = summary.periodIncomeMinor + summary.periodExpenseMinor;
  const incomeShare =
    totalVolume > 0 ? Math.round((summary.periodIncomeMinor / totalVolume) * 100) : 0;
  const expenseShare = totalVolume > 0 ? Math.max(0, 100 - incomeShare) : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* 1. Total Balance Hero Card (inspired by Novamint + Raxon) */}
      <div className="hero-balance-card rounded-[20px] p-5 sm:p-6 lg:col-span-6 flex flex-col justify-between min-h-[218px] relative overflow-hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-slate-300">
            <span className="h-8 w-8 rounded-xl bg-white/10 flex items-center justify-center">
              <Wallet className="h-4 w-4 text-emerald-400" />
            </span>
            <span className="text-sm font-medium">Total Balance</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-slate-200 border border-white/10">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {CURRENCIES[currency].code}
            </span>
            <button
              type="button"
              onClick={() => setHidden((h) => !h)}
              aria-label={hidden ? 'Show balance' : 'Hide balance'}
              className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center text-slate-200 transition-colors cursor-pointer"
            >
              {hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        <div className="flex items-end justify-between gap-4 my-5">
          <div className="min-w-0">
            <p
              className="text-3xl sm:text-[40px] font-semibold tracking-tight tabular-nums leading-none"
              data-testid="total-balance-value"
            >
              {hidden ? (
                '••••••••'
              ) : (
                <>
                  <span>{balanceParts.main}</span>
                  <span className="text-xl sm:text-2xl text-slate-400 font-normal">
                    {balanceParts.fraction}
                  </span>
                </>
              )}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {summary.savingsRate !== null ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/20 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums">
                  {summary.savingsRate >= 0 ? '▲' : '▼'} {summary.savingsRate}% savings rate
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-white/10 text-slate-300 px-2.5 py-0.5 text-[11px]">
                  All-time cumulative net balance
                </span>
              )}
            </div>
          </div>

          {/* Mini 6-month balance sparkline */}
          <div className="hidden sm:block w-32 h-14 shrink-0" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sparkData} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.06)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload as { label: string; value: number };
                    return (
                      <div className="rounded-lg bg-slate-900/95 border border-white/15 px-2 py-1 text-[10px] text-white shadow-lg">
                        <span className="text-slate-400">{item.label}: </span>
                        <span className="font-semibold tabular-nums">
                          {formatCurrency(item.value * 100, currency, { compact: true })}
                        </span>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="value" fill="#10b981" fillOpacity={0.85} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onQuickAdd('income')}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
          >
            <ArrowDownLeft className="h-3.5 w-3.5" />
            Add Income
          </button>
          <button
            type="button"
            onClick={() => onQuickAdd('expense')}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white/10 hover:bg-white/16 text-white text-xs font-medium border border-white/10 transition-colors cursor-pointer"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
            Add Expense
          </button>
          <Link
            href="/transactions?import=1"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white/10 hover:bg-white/16 text-slate-200 text-xs font-medium border border-white/10 transition-colors"
          >
            <Upload className="h-3.5 w-3.5" />
            Import CSV
          </Link>
        </div>
      </div>

      {/* Right Column Stack: Income, Expenses, Net Savings */}
      <div className="lg:col-span-6 flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
          {/* 2. Monthly / Period Income */}
          <div className="surface-card p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-[var(--fg-secondary)]">
                Income
              </span>
              <span className="h-8 w-8 rounded-xl bg-emerald-500/12 text-emerald-500 flex items-center justify-center">
                <ArrowDownLeft className="h-4 w-4" />
              </span>
            </div>
            <div className="my-3">
              <p
                className="text-2xl font-semibold tracking-tight tabular-nums text-[var(--fg-primary)]"
                data-testid="period-income-value"
              >
                {hidden ? '••••••' : formatCurrency(summary.periodIncomeMinor, currency)}
              </p>
              <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">{rangeLabel}</p>
            </div>
            <DeltaBadge
              pct={summary.incomeChangePct}
              hasPrior={summary.previousPeriodHasData}
            />
          </div>

          {/* 3. Monthly / Period Expenses */}
          <div className="surface-card p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-[var(--fg-secondary)]">
                Expenses
              </span>
              <span className="h-8 w-8 rounded-xl bg-red-500/12 text-red-500 flex items-center justify-center">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
            <div className="my-3">
              <p
                className="text-2xl font-semibold tracking-tight tabular-nums text-[var(--fg-primary)]"
                data-testid="period-expense-value"
              >
                {hidden ? '••••••' : formatCurrency(summary.periodExpenseMinor, currency)}
              </p>
              <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">{rangeLabel}</p>
            </div>
            <DeltaBadge
              pct={summary.expenseChangePct}
              invertGood
              hasPrior={summary.previousPeriodHasData}
            />
          </div>
        </div>

        {/* 4. Net Savings Card with Segmented Ratio Bar */}
        <div className="surface-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="h-8 w-8 rounded-xl bg-cyan-500/12 text-cyan-500 flex items-center justify-center">
                <PiggyBank className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-[var(--fg-secondary)]">Net Savings</p>
              </div>
            </div>
            <DeltaBadge
              pct={summary.netChangePct}
              hasPrior={summary.previousPeriodHasData}
            />
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-2 my-2.5">
            <p
              className={cn(
                'text-2xl font-semibold tracking-tight tabular-nums',
                summary.netSavingsMinor < 0 ? 'text-red-500' : 'text-[var(--fg-primary)]'
              )}
              data-testid="net-savings-value"
            >
              {hidden ? '••••••' : formatCurrency(summary.netSavingsMinor, currency, { signed: true })}
            </p>
            <div className="flex items-center gap-3 text-[11px] text-[var(--fg-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Income {incomeShare}%
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                Expenses {expenseShare}%
              </span>
              {summary.savingsRate !== null && (
                <span className="hidden sm:inline-flex items-center gap-1.5 text-cyan-400 font-medium">
                  Rate {summary.savingsRate}%
                </span>
              )}
            </div>
          </div>

          {/* Segmented ratio bar (sums cleanly to 100%) */}
          <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden flex gap-0.5">
            {incomeShare > 0 && (
              <div
                className={cn(
                  'h-full bg-emerald-500 transition-all duration-300',
                  expenseShare === 0 ? 'rounded-full' : 'rounded-l-full'
                )}
                style={{ width: `${incomeShare}%` }}
              />
            )}
            {expenseShare > 0 && (
              <div
                className={cn(
                  'h-full bg-amber-500 transition-all duration-300',
                  incomeShare === 0 ? 'rounded-full' : 'rounded-r-full'
                )}
                style={{ width: `${expenseShare}%` }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
