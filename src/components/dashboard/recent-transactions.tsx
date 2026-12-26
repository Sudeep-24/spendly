'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Pencil, Trash2 } from 'lucide-react';
import { useFinance } from '@/components/providers/finance-provider';
import { CategoryIcon } from '@/components/ui/category-icon';
import { formatDisplayDate } from '@/lib/constants';
import { formatCurrency } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type { Transaction } from '@/types/finance';

interface RecentTransactionsProps {
  transactions: Transaction[];
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
}

type FilterTab = 'all' | 'income' | 'expense';

export function RecentTransactions({
  transactions,
  onEdit,
  onDelete,
}: RecentTransactionsProps) {
  const { currency } = useFinance();
  const [filter, setFilter] = useState<FilterTab>('all');

  const filtered = transactions
    .filter((t) => (filter === 'all' ? true : t.type === filter))
    .slice(0, 7);

  return (
    <div className="surface-card p-5 sm:p-6 flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-[var(--fg-primary)]">
            Recent Transactions
          </h2>
          <p className="text-xs text-[var(--fg-muted)] mt-0.5">
            Latest recorded activity
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="inline-flex items-center p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
            role="group"
            aria-label="Filter recent transactions"
          >
            {(['all', 'income', 'expense'] as FilterTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-all cursor-pointer',
                  filter === tab
                    ? 'bg-[var(--bg-surface)] text-[var(--fg-primary)] shadow-sm border border-[var(--border-subtle)]'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                )}
              >
                {tab}
              </button>
            ))}
          </div>

          <Link
            href="/transactions"
            className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-emerald-500 hover:text-emerald-400 transition-colors"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-12 flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40">
          <p className="text-sm font-medium text-[var(--fg-secondary)]">
            No {filter === 'all' ? '' : filter} transactions found
          </p>
          <p className="text-xs text-[var(--fg-muted)] mt-1">
            Use &ldquo;Add Transaction&rdquo; or import a CSV statement to get started.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-fixed">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">
                <th className="py-2.5 pr-2 font-medium w-[44%] sm:w-[38%]">Description</th>
                <th className="py-2.5 px-2 font-medium hidden sm:table-cell w-[19%]">Category</th>
                <th className="py-2.5 px-2 font-medium hidden md:table-cell w-[17%]">Date</th>
                <th className="py-2.5 px-2 font-medium text-right w-[32%] sm:w-[16%]">Amount</th>
                <th className="py-2.5 pl-2 font-medium text-right hidden sm:table-cell w-[68px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((tx) => (
                <tr
                  key={tx.id}
                  onClick={() => onEdit(tx)}
                  className="group hover:bg-[var(--bg-elevated)]/60 transition-colors cursor-pointer sm:cursor-default"
                >
                  <td className="py-3 pr-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CategoryIcon category={tx.category} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[var(--fg-primary)] truncate">
                          {tx.description}
                        </p>
                        <p className="text-[11px] text-[var(--fg-muted)] truncate sm:hidden">
                          {tx.category} · {formatDisplayDate(tx.transaction_date)}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-2 hidden sm:table-cell">
                    <span className="inline-flex items-center rounded-lg bg-[var(--bg-elevated)] px-2 py-0.5 text-xs text-[var(--fg-secondary)] border border-[var(--border-subtle)] truncate max-w-full">
                      {tx.category}
                    </span>
                  </td>
                  <td className="py-3 px-2 hidden md:table-cell text-xs text-[var(--fg-muted)] whitespace-nowrap">
                    {formatDisplayDate(tx.transaction_date)}
                  </td>
                  <td
                    className={cn(
                      'py-3 px-2 text-right text-sm font-semibold tabular-nums whitespace-nowrap',
                      tx.type === 'income' ? 'text-emerald-500' : 'text-[var(--fg-primary)]'
                    )}
                  >
                    {formatCurrency(tx.amount_minor, currency, { type: tx.type })}
                  </td>
                  <td className="py-3 pl-2 text-right whitespace-nowrap hidden sm:table-cell">
                    <div className="inline-flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEdit(tx);
                        }}
                        aria-label={`Edit ${tx.description}`}
                        className="h-7 w-7 rounded-lg inline-flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(tx);
                        }}
                        aria-label={`Delete ${tx.description}`}
                        className="h-7 w-7 rounded-lg inline-flex items-center justify-center text-[var(--fg-muted)] hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="sm:hidden pt-3 mt-2 border-t border-[var(--border-subtle)] flex justify-center">
        <Link
          href="/transactions"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-500"
        >
          View All Transactions
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
