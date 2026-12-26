'use client';

import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, CheckCircle2, Info, Sparkles, TrendingDown } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { useFinance } from '@/components/providers/finance-provider';
import {
  buildCashFlowSeries,
  buildCategoryBreakdown,
  calculatePeriodTotals,
  calculateSavingsRate,
  filterTransactionsByDateRange,
  generateInsights,
  resolveDateRange,
} from '@/lib/calculations';
import { getCurrentMonthKey } from '@/lib/constants';
import { formatAxisAmount, formatCurrency } from '@/lib/currency';
import { cn } from '@/lib/utils';

export default function AnalyticsPage() {
  const { transactions, budgets, currency, dateRange } = useFinance();
  const currentMonth = getCurrentMonthKey();

  const range = useMemo(() => resolveDateRange(dateRange), [dateRange]);
  const periodTx = useMemo(
    () => filterTransactionsByDateRange(transactions, range.startDate, range.endDate),
    [transactions, range.startDate, range.endDate]
  );

  const periodTotals = useMemo(
    () => calculatePeriodTotals(transactions, range.startDate, range.endDate),
    [transactions, range.startDate, range.endDate]
  );

  const savingsRate = useMemo(
    () => calculateSavingsRate(periodTotals.incomeMinor, periodTotals.expenseMinor),
    [periodTotals]
  );

  const monthlySeries = useMemo(
    () => buildCashFlowSeries(transactions, dateRange === 'this_year' || dateRange === 'all_time' ? 'yearly' : 'monthly'),
    [transactions, dateRange]
  );

  const savingsRateSeries = useMemo(
    () =>
      monthlySeries.map((pt) => ({
        label: pt.label,
        rate: calculateSavingsRate(pt.incomeMinor, pt.expenseMinor) ?? 0,
        hasIncome: pt.incomeMinor > 0,
      })),
    [monthlySeries]
  );

  const categoryBreakdown = useMemo(
    () => buildCategoryBreakdown(periodTx, 'expense'),
    [periodTx]
  );

  const insights = useMemo(
    () => generateInsights(transactions, budgets, currentMonth, currency),
    [transactions, budgets, currentMonth, currency]
  );

  return (
    <AppShell
      title="Analytics"
      subtitle="Income trends, expense drivers, savings rate, and data-backed insights"
      showDateRange
    >
      <div className="space-y-5">
        {/* Top Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="surface-card p-5">
            <p className="text-xs text-[var(--fg-muted)]">Period Income</p>
            <p className="text-2xl font-semibold tabular-nums text-emerald-500 mt-1">
              {formatCurrency(periodTotals.incomeMinor, currency)}
            </p>
            <p className="text-[11px] text-[var(--fg-muted)] mt-1">{range.label}</p>
          </div>
          <div className="surface-card p-5">
            <p className="text-xs text-[var(--fg-muted)]">Period Expenses</p>
            <p className="text-2xl font-semibold tabular-nums mt-1">
              {formatCurrency(periodTotals.expenseMinor, currency)}
            </p>
            <p className="text-[11px] text-[var(--fg-muted)] mt-1">{range.label}</p>
          </div>
          <div className="surface-card p-5">
            <p className="text-xs text-[var(--fg-muted)]">Savings Rate</p>
            <p
              className={cn(
                'text-2xl font-semibold tabular-nums mt-1',
                savingsRate === null
                  ? 'text-[var(--fg-muted)]'
                  : savingsRate >= 0
                  ? 'text-cyan-400'
                  : 'text-red-500'
              )}
            >
              {savingsRate === null ? '—' : `${savingsRate}%`}
            </p>
            <p className="text-[11px] text-[var(--fg-muted)] mt-1">
              {savingsRate === null ? 'No income recorded in range' : '(Income − Expenses) / Income'}
            </p>
          </div>
          <div className="surface-card p-5">
            <p className="text-xs text-[var(--fg-muted)]">Top Expense Category</p>
            <p className="text-2xl font-semibold truncate mt-1">
              {categoryBreakdown[0]?.category ?? '—'}
            </p>
            <p className="text-[11px] text-[var(--fg-muted)] mt-1">
              {categoryBreakdown[0]
                ? `${formatCurrency(categoryBreakdown[0].amountMinor, currency)} (${categoryBreakdown[0].percentage}%)`
                : 'No expenses yet'}
            </p>
          </div>
        </div>

        {/* Data-Grounded Insights */}
        <div className="surface-card p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="h-4 w-4 text-emerald-500" />
            <h2 className="text-base font-semibold text-[var(--fg-primary)]">
              Insights From Your Data
            </h2>
          </div>

          {insights.length === 0 ? (
            <p className="text-sm text-[var(--fg-muted)]">
              Record transactions and set budgets across at least two months to unlock trend comparisons and spending insights.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {insights.map((ins) => {
                const Icon =
                  ins.tone === 'positive'
                    ? CheckCircle2
                    : ins.tone === 'warning'
                    ? AlertCircle
                    : ins.tone === 'negative'
                    ? TrendingDown
                    : Info;
                return (
                  <div
                    key={ins.id}
                    className={cn(
                      'rounded-xl border p-3.5 space-y-1',
                      ins.tone === 'positive' && 'border-emerald-500/25 bg-emerald-500/[0.07]',
                      ins.tone === 'warning' && 'border-amber-500/25 bg-amber-500/[0.07]',
                      ins.tone === 'negative' && 'border-red-500/25 bg-red-500/[0.07]',
                      ins.tone === 'neutral' && 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0',
                          ins.tone === 'positive' && 'text-emerald-500',
                          ins.tone === 'warning' && 'text-amber-500',
                          ins.tone === 'negative' && 'text-red-500',
                          ins.tone === 'neutral' && 'text-cyan-400'
                        )}
                      />
                      <p className="text-xs font-semibold text-[var(--fg-primary)]">{ins.title}</p>
                    </div>
                    <p className="text-xs text-[var(--fg-secondary)] leading-relaxed">{ins.detail}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Income & Expense Trend */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <div className="surface-card p-5 sm:p-6">
            <h2 className="text-base font-semibold text-[var(--fg-primary)]">
              Monthly Income vs. Expenses
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5 mb-4">
              Month-to-month cash flow comparison
            </p>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlySeries} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.14)" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#8b9bb0', fontSize: 12 }} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#8b9bb0', fontSize: 11 }}
                    tickFormatter={(v) => formatAxisAmount(Number(v), currency)}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(148,163,184,0.06)' }}
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      return (
                        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 shadow-xl text-xs tabular-nums">
                          <p className="font-semibold mb-1.5">{label}</p>
                          {payload.map((p) => (
                            <p key={String(p.name)} style={{ color: p.color }}>
                              {p.name}: {formatCurrency(Math.round(Number(p.value) * 100), currency)}
                            </p>
                          ))}
                        </div>
                      );
                    }}
                  />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={26} isAnimationActive={false} />
                  <Bar dataKey="expense" name="Expenses" fill="#64748b" radius={[6, 6, 0, 0]} maxBarSize={26} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Savings Rate Trend */}
          <div className="surface-card p-5 sm:p-6">
            <h2 className="text-base font-semibold text-[var(--fg-primary)]">
              Savings Rate Trend
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5 mb-4">
              Percentage of income retained each month
            </p>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={savingsRateSeries} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                  <defs>
                    <linearGradient id="spendlyRateGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.14)" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#8b9bb0', fontSize: 12 }} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#8b9bb0', fontSize: 11 }}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload as { rate: number; hasIncome: boolean };
                      return (
                        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 shadow-xl text-xs">
                          <p className="font-semibold">{label}</p>
                          <p className="text-emerald-500 tabular-nums mt-0.5">
                            {pt.hasIncome ? `${pt.rate}% saved` : 'No income recorded'}
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="rate"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#spendlyRateGrad)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Highest Spending Categories Horizontal Bar */}
        <div className="surface-card p-5 sm:p-6">
          <h2 className="text-base font-semibold text-[var(--fg-primary)]">
            Highest Spending Categories
          </h2>
          <p className="text-xs text-[var(--fg-muted)] mt-0.5 mb-4">{range.label}</p>

          {categoryBreakdown.length === 0 ? (
            <p className="text-sm text-[var(--fg-muted)] py-8 text-center">
              No expense transactions recorded in this date range.
            </p>
          ) : (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryBreakdown.slice(0, 8)}
                  layout="vertical"
                  margin={{ top: 0, right: 20, left: 20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(148,163,184,0.12)" />
                  <XAxis
                    type="number"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#8b9bb0', fontSize: 11 }}
                    tickFormatter={(v) => formatAxisAmount(Number(v), currency)}
                  />
                  <YAxis
                    type="category"
                    dataKey="category"
                    axisLine={false}
                    tickLine={false}
                    width={100}
                    tick={{ fill: '#cbd5e1', fontSize: 12 }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(148,163,184,0.06)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const item = payload[0].payload as (typeof categoryBreakdown)[number];
                      return (
                        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 shadow-xl text-xs">
                          <p className="font-semibold">{item.category}</p>
                          <p className="tabular-nums text-[var(--fg-secondary)] mt-0.5">
                            {formatCurrency(item.amountMinor, currency)} · {item.percentage}% ({item.count} tx)
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="amount" radius={[0, 6, 6, 0]} maxBarSize={24} isAnimationActive={false}>
                    {categoryBreakdown.slice(0, 8).map((entry) => (
                      <Cell key={entry.category} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
