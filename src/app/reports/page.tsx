'use client';

import { useMemo, useState } from 'react';
import { Download, FileText, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/app-shell';
import { useFinance } from '@/components/providers/finance-provider';
import { Button } from '@/components/ui/button';
import { calculateReport, getMonthBounds } from '@/lib/calculations';
import { formatDisplayDate, formatMonthLabel, getCurrentMonthKey } from '@/lib/constants';
import { exportTransactionsToCsv } from '@/lib/csv';
import { formatCurrency } from '@/lib/currency';
import { cn } from '@/lib/utils';

export default function ReportsPage() {
  const { transactions, currency, profile } = useFinance();
  const [mode, setMode] = useState<'month' | 'custom'>('month');
  const [monthKey, setMonthKey] = useState(() => getCurrentMonthKey());
  const [customStart, setCustomStart] = useState(() => getMonthBounds(getCurrentMonthKey()).startDate);
  const [customEnd, setCustomEnd] = useState(() => getMonthBounds(getCurrentMonthKey()).endDate);

  const report = useMemo(() => {
    if (mode === 'month') {
      const bounds = getMonthBounds(monthKey);
      return calculateReport(
        transactions,
        bounds.startDate,
        bounds.endDate,
        formatMonthLabel(monthKey)
      );
    }
    return calculateReport(
      transactions,
      customStart || '1970-01-01',
      customEnd || '2999-12-31',
      `${formatDisplayDate(customStart)} – ${formatDisplayDate(customEnd)}`
    );
  }, [transactions, mode, monthKey, customStart, customEnd]);

  const handleExportCsv = () => {
    if (report.transactions.length === 0) {
      toast.error('No transactions in this report range to export.');
      return;
    }
    const csv = exportTransactionsToCsv(report.transactions);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spendly-report-${report.startDate}-to-${report.endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Report exported as CSV');
  };

  return (
    <AppShell
      title="Financial Reports"
      subtitle="Generate monthly summaries, export CSV ledgers, or print clean PDF reports"
      headerActions={
        <div className="hidden sm:flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleExportCsv} className="h-9">
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={() => window.print()} className="h-9">
            <Printer className="h-3.5 w-3.5" />
            Print Report
          </Button>
        </div>
      }
    >
      <div className="space-y-5 print-container">
        {/* Selector Controls (hidden when printing) */}
        <div className="no-print surface-card p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setMode('month')}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-all',
                  mode === 'month'
                    ? 'bg-[var(--bg-surface)] text-[var(--fg-primary)] shadow-sm border border-[var(--border-subtle)]'
                    : 'text-[var(--fg-muted)]'
                )}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setMode('custom')}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-all',
                  mode === 'custom'
                    ? 'bg-[var(--bg-surface)] text-[var(--fg-primary)] shadow-sm border border-[var(--border-subtle)]'
                    : 'text-[var(--fg-muted)]'
                )}
              >
                Custom Range
              </button>
            </div>

            {mode === 'month' ? (
              <input
                type="month"
                aria-label="Select report month"
                value={monthKey}
                onChange={(e) => setMonthKey(e.target.value)}
                className="h-9 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none"
              />
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  aria-label="Report start date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="h-9 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--fg-primary)]"
                />
                <span className="text-xs text-[var(--fg-muted)]">to</span>
                <input
                  type="date"
                  aria-label="Report end date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="h-9 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--fg-primary)]"
                />
              </div>
            )}
          </div>

          <div className="flex sm:hidden items-center gap-2 w-full">
            <Button variant="secondary" size="sm" onClick={handleExportCsv} className="flex-1">
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
            <Button variant="secondary" size="sm" onClick={() => window.print()} className="flex-1">
              <Printer className="h-3.5 w-3.5" /> Print
            </Button>
          </div>
        </div>

        {/* Printable Report Header */}
        <div className="surface-card p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
            <div>
              <div className="inline-flex items-center gap-2 text-emerald-500 text-xs font-semibold uppercase tracking-wider mb-1">
                <FileText className="h-3.5 w-3.5" /> Spendly Statement Report
              </div>
              <h2 className="text-2xl font-semibold tracking-tight">{report.label}</h2>
              <p className="text-xs text-[var(--fg-muted)] mt-1">
                Prepared for {profile.display_name} · Currency: {currency} ·{' '}
                {report.transactionCount} transaction{report.transactionCount === 1 ? '' : 's'}
              </p>
            </div>
            <p className="text-xs text-[var(--fg-muted)]">
              Generated {new Date().toLocaleDateString('en-IN', { dateStyle: 'medium' })}
            </p>
          </div>

          {/* Summary KPI Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-[var(--bg-elevated)] p-4 border border-[var(--border-subtle)]">
              <p className="text-xs text-[var(--fg-muted)]">Total Income</p>
              <p className="text-xl font-semibold tabular-nums text-emerald-500 mt-1">
                {formatCurrency(report.incomeMinor, currency)}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] p-4 border border-[var(--border-subtle)]">
              <p className="text-xs text-[var(--fg-muted)]">Total Expenses</p>
              <p className="text-xl font-semibold tabular-nums mt-1">
                {formatCurrency(report.expenseMinor, currency)}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] p-4 border border-[var(--border-subtle)]">
              <p className="text-xs text-[var(--fg-muted)]">Net Savings</p>
              <p
                className={cn(
                  'text-xl font-semibold tabular-nums mt-1',
                  report.netMinor < 0 ? 'text-red-500' : 'text-cyan-400'
                )}
              >
                {formatCurrency(report.netMinor, currency, { signed: true })}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] p-4 border border-[var(--border-subtle)]">
              <p className="text-xs text-[var(--fg-muted)]">Savings Rate</p>
              <p className="text-xl font-semibold tabular-nums mt-1">
                {report.savingsRate === null ? '—' : `${report.savingsRate}%`}
              </p>
            </div>
          </div>

          {/* Category Breakdowns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-sm font-semibold mb-3">Expenses by Category</h3>
              {report.expenseByCategory.length === 0 ? (
                <p className="text-xs text-[var(--fg-muted)]">No expenses in this period.</p>
              ) : (
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[var(--fg-muted)] text-left">
                      <th className="py-2 font-medium">Category</th>
                      <th className="py-2 font-medium text-right">Share</th>
                      <th className="py-2 font-medium text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {report.expenseByCategory.map((item) => (
                      <tr key={item.category}>
                        <td className="py-2 flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          {item.category}
                        </td>
                        <td className="py-2 text-right tabular-nums text-[var(--fg-muted)]">
                          {item.percentage}%
                        </td>
                        <td className="py-2 text-right tabular-nums font-medium">
                          {formatCurrency(item.amountMinor, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div>
              <h3 className="text-sm font-semibold mb-3">Income by Category</h3>
              {report.incomeByCategory.length === 0 ? (
                <p className="text-xs text-[var(--fg-muted)]">No income in this period.</p>
              ) : (
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[var(--fg-muted)] text-left">
                      <th className="py-2 font-medium">Category</th>
                      <th className="py-2 font-medium text-right">Share</th>
                      <th className="py-2 font-medium text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {report.incomeByCategory.map((item) => (
                      <tr key={item.category}>
                        <td className="py-2 flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          {item.category}
                        </td>
                        <td className="py-2 text-right tabular-nums text-[var(--fg-muted)]">
                          {item.percentage}%
                        </td>
                        <td className="py-2 text-right tabular-nums font-medium text-emerald-500">
                          {formatCurrency(item.amountMinor, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Transaction Ledger */}
          <div>
            <h3 className="text-sm font-semibold mb-3">Transaction Ledger</h3>
            {report.transactions.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)]">No transactions recorded in this date range.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[var(--fg-muted)] text-left">
                      <th className="py-2 pr-3 font-medium">Date</th>
                      <th className="py-2 px-3 font-medium">Description</th>
                      <th className="py-2 px-3 font-medium">Category</th>
                      <th className="py-2 px-3 font-medium">Type</th>
                      <th className="py-2 pl-3 font-medium text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {report.transactions.map((t) => (
                      <tr key={t.id}>
                        <td className="py-2 pr-3 whitespace-nowrap text-[var(--fg-muted)] tabular-nums">
                          {formatDisplayDate(t.transaction_date)}
                        </td>
                        <td className="py-2 px-3 font-medium">{t.description}</td>
                        <td className="py-2 px-3 text-[var(--fg-secondary)]">{t.category}</td>
                        <td className="py-2 px-3 capitalize">{t.type}</td>
                        <td
                          className={cn(
                            'py-2 pl-3 text-right font-semibold tabular-nums whitespace-nowrap',
                            t.type === 'income' ? 'text-emerald-500' : ''
                          )}
                        >
                          {formatCurrency(t.amount_minor, currency, { type: t.type })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
