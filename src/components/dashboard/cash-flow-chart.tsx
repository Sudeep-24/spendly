'use client';

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFinance } from '@/components/providers/finance-provider';
import { formatAxisAmount, formatCurrency } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type { CashFlowPoint, CashFlowView } from '@/types/finance';

interface CashFlowChartProps {
  data: CashFlowPoint[];
  view: CashFlowView;
  onViewChange: (view: CashFlowView) => void;
}

const VIEW_OPTIONS: { value: CashFlowView; label: string }[] = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

export function CashFlowChart({ data, view, onViewChange }: CashFlowChartProps) {
  const { currency } = useFinance();
  const hasData = data.some((d) => d.incomeMinor > 0 || d.expenseMinor > 0);

  return (
    <div className="surface-card p-5 sm:p-6 flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-[var(--fg-primary)]">
            Cash Flow
          </h2>
          <p className="text-xs text-[var(--fg-muted)] mt-0.5">
            Income vs. expenses and net cash flow over time
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
          role="group"
          aria-label="Cash flow timeframe"
        >
          {VIEW_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onViewChange(opt.value)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer',
                view === opt.value
                  ? 'bg-[var(--bg-surface)] text-[var(--fg-primary)] shadow-sm border border-[var(--border-subtle)]'
                  : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {!hasData ? (
        <div className="h-[280px] flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40">
          <p className="text-sm font-medium text-[var(--fg-secondary)]">
            No cash flow activity yet
          </p>
          <p className="text-xs text-[var(--fg-muted)] mt-1 max-w-xs">
            Add income or expense transactions to visualize your weekly, monthly, and yearly trends.
          </p>
        </div>
      ) : (
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="rgba(148, 163, 184, 0.14)"
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#8b9bb0', fontSize: 12 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#8b9bb0', fontSize: 11 }}
                tickFormatter={(v) => formatAxisAmount(Number(v), currency)}
                width={62}
              />
              <Tooltip
                cursor={{ fill: 'rgba(148, 163, 184, 0.06)' }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0].payload as CashFlowPoint;
                  return (
                    <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 shadow-xl min-w-[180px]">
                      <p className="text-xs font-semibold text-[var(--fg-primary)] mb-2">
                        {label}
                      </p>
                      <div className="space-y-1.5 text-xs tabular-nums">
                        <div className="flex items-center justify-between gap-4">
                          <span className="inline-flex items-center gap-1.5 text-[var(--fg-secondary)]">
                            <span className="h-2 w-2 rounded-full bg-emerald-500" />
                            Income
                          </span>
                          <span className="font-medium text-emerald-500">
                            {formatCurrency(row.incomeMinor, currency)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="inline-flex items-center gap-1.5 text-[var(--fg-secondary)]">
                            <span className="h-2 w-2 rounded-full bg-slate-400" />
                            Expenses
                          </span>
                          <span className="font-medium text-[var(--fg-primary)]">
                            {formatCurrency(row.expenseMinor, currency)}
                          </span>
                        </div>
                        <div className="pt-1.5 mt-1 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4">
                          <span className="inline-flex items-center gap-1.5 text-[var(--fg-secondary)]">
                            <span className="h-2 w-2 rounded-full bg-cyan-400" />
                            Net Flow
                          </span>
                          <span
                            className={cn(
                              'font-semibold',
                              row.netMinor < 0 ? 'text-red-500' : 'text-cyan-400'
                            )}
                          >
                            {formatCurrency(row.netMinor, currency, { signed: true })}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <Legend
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }}
              />
              <Bar
                dataKey="income"
                name="Income"
                fill="#10b981"
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
                isAnimationActive={false}
              />
              <Bar
                dataKey="expense"
                name="Expenses"
                fill="#64748b"
                fillOpacity={0.65}
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="net"
                name="Net Cash Flow"
                stroke="#22d3ee"
                strokeWidth={2.25}
                dot={{ r: 3, fill: '#22d3ee', strokeWidth: 0 }}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
