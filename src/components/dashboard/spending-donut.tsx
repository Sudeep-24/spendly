'use client';

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useFinance } from '@/components/providers/finance-provider';
import { formatCurrency } from '@/lib/currency';
import type { CategoryBreakdownItem } from '@/types/finance';

interface SpendingDonutProps {
  items: CategoryBreakdownItem[];
  totalExpenseMinor: number;
  rangeLabel: string;
}

export function SpendingDonut({ items, totalExpenseMinor, rangeLabel }: SpendingDonutProps) {
  const { currency } = useFinance();
  const displayItems = items.slice(0, 6);
  const otherAmount = items.slice(6).reduce((sum, i) => sum + i.amountMinor, 0);
  const otherPct =
    totalExpenseMinor > 0 ? Math.round((otherAmount / totalExpenseMinor) * 1000) / 10 : 0;

  const chartData =
    otherAmount > 0
      ? [
          ...displayItems,
          {
            category: 'More Categories',
            color: '#64748b',
            amountMinor: otherAmount,
            amount: otherAmount / 100,
            percentage: otherPct,
            count: items.slice(6).reduce((s, i) => s + i.count, 0),
          },
        ]
      : displayItems;

  return (
    <div className="surface-card p-5 sm:p-6 flex flex-col">
      <div className="mb-3">
        <h2 className="text-base font-semibold tracking-tight text-[var(--fg-primary)]">
          Spending Breakdown
        </h2>
        <p className="text-xs text-[var(--fg-muted)] mt-0.5">{rangeLabel}</p>
      </div>

      {items.length === 0 || totalExpenseMinor === 0 ? (
        <div className="flex-1 min-h-[260px] flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40">
          <p className="text-sm font-medium text-[var(--fg-secondary)]">
            No expenses recorded
          </p>
          <p className="text-xs text-[var(--fg-muted)] mt-1 max-w-[210px]">
            Category totals and percentages appear once you add expenses for this period.
          </p>
        </div>
      ) : (
        <div className="flex-1 flex flex-col justify-between gap-4">
          <div className="relative h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="amountMinor"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={82}
                  paddingAngle={2.5}
                  stroke="none"
                  isAnimationActive={false}
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.category} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload as CategoryBreakdownItem;
                    return (
                      <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 shadow-xl text-xs">
                        <p className="font-semibold text-[var(--fg-primary)]">{item.category}</p>
                        <p className="tabular-nums text-[var(--fg-secondary)] mt-0.5">
                          {formatCurrency(item.amountMinor, currency)} ({item.percentage}%)
                        </p>
                      </div>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center label */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">
                Total
              </span>
              <span className="text-base font-semibold tabular-nums text-[var(--fg-primary)] mt-0.5">
                {formatCurrency(totalExpenseMinor, currency, { compact: true })}
              </span>
            </div>
          </div>

          <ul className="space-y-2">
            {chartData.slice(0, 5).map((item) => (
              <li
                key={item.category}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-[var(--fg-secondary)] truncate">{item.category}</span>
                </div>
                <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                  <span className="text-[var(--fg-muted)]">{item.percentage}%</span>
                  <span className="font-medium text-[var(--fg-primary)]">
                    {formatCurrency(item.amountMinor, currency, { showDecimals: false })}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
