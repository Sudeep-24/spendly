'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/app-shell';
import { useFinance } from '@/components/providers/finance-provider';
import { TransactionModal } from '@/components/transactions/transaction-modal';
import { CsvImportModal } from '@/components/transactions/csv-import-modal';
import { Button } from '@/components/ui/button';
import { CategoryIcon } from '@/components/ui/category-icon';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDisplayDate, SYSTEM_CATEGORIES } from '@/lib/constants';
import { exportTransactionsToCsv } from '@/lib/csv';
import { formatCurrency } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type { Transaction } from '@/types/finance';

const PAGE_SIZE = 12;

function TransactionsContent() {
  const searchParams = useSearchParams();
  const { transactions, currency, isLoading, deleteTransaction } = useFinance();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'amount'>('date');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get('import') === '1') {
      setImportOpen(true);
    }
  }, [searchParams]);

  const allCategories = useMemo(() => {
    const names = new Set<string>(SYSTEM_CATEGORIES.map((c) => c.name));
    transactions.forEach((t) => names.add(t.category));
    return Array.from(names).sort();
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((t) => {
        if (typeFilter !== 'all' && t.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
        if (startDate && t.transaction_date < startDate) return false;
        if (endDate && t.transaction_date > endDate) return false;
        if (q) {
          const hit =
            t.description.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q) ||
            (t.notes ?? '').toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const cmp =
          sortBy === 'date'
            ? a.transaction_date.localeCompare(b.transaction_date)
            : a.amount_minor - b.amount_minor;
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [transactions, search, typeFilter, categoryFilter, startDate, endDate, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const t of filtered) {
      if (t.type === 'income') income += t.amount_minor;
      else expense += t.amount_minor;
    }
    return { income, expense, net: income - expense };
  }, [filtered]);

  const toggleSort = (col: 'date' | 'amount') => {
    if (sortBy === col) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(col);
      setSortDir('desc');
    }
    setPage(1);
  };

  const handleExport = () => {
    if (filtered.length === 0) {
      toast.error('No transactions to export.');
      return;
    }
    const csv = exportTransactionsToCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spendly-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} transactions`);
  };

  const handleConfirmDelete = async () => {
    if (!deletingTx) return;
    setIsDeleting(true);
    try {
      await deleteTransaction(deletingTx.id);
      setDeletingTx(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AppShell
      title="Transactions"
      subtitle="Add, search, filter, sort, import, and export your financial ledger"
      headerActions={
        <div className="hidden sm:flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setImportOpen(true)} className="h-9">
            <Upload className="h-3.5 w-3.5" />
            Import CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={handleExport} className="h-9">
            <Download className="h-3.5 w-3.5" />
            Export
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Compact Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="surface-card p-4">
            <p className="text-xs text-[var(--fg-muted)]">Filtered Income</p>
            <p className="text-xl font-semibold tabular-nums text-emerald-500 mt-1">
              {formatCurrency(summary.income, currency)}
            </p>
          </div>
          <div className="surface-card p-4">
            <p className="text-xs text-[var(--fg-muted)]">Filtered Expenses</p>
            <p className="text-xl font-semibold tabular-nums text-[var(--fg-primary)] mt-1">
              {formatCurrency(summary.expense, currency)}
            </p>
          </div>
          <div className="surface-card p-4">
            <p className="text-xs text-[var(--fg-muted)]">
              Net Flow ({filtered.length} item{filtered.length === 1 ? '' : 's'})
            </p>
            <p
              className={cn(
                'text-xl font-semibold tabular-nums mt-1',
                summary.net < 0 ? 'text-red-500' : 'text-cyan-400'
              )}
            >
              {formatCurrency(summary.net, currency, { signed: true })}
            </p>
          </div>
        </div>

        {/* Mobile CSV actions */}
        <div className="flex sm:hidden items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setImportOpen(true)} className="flex-1">
            <Upload className="h-3.5 w-3.5" />
            Import CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={handleExport} className="flex-1">
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>

        {/* Filter Bar */}
        <div className="surface-card p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-3">
          <div className="relative xl:col-span-4">
            <Search className="h-4 w-4 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search description, category, notes…"
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by type"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value as 'all' | 'income' | 'expense');
              setPage(1);
            }}
            className="h-10 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none xl:col-span-2"
          >
            <option value="all">All Types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none xl:col-span-2"
          >
            <option value="all">All Categories</option>
            {allCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <input
            type="date"
            aria-label="Start date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none xl:col-span-2"
          />

          <input
            type="date"
            aria-label="End date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none xl:col-span-2"
          />
        </div>

        {/* Table Card */}
        <div className="surface-card overflow-hidden">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : paged.length === 0 ? (
            <div className="py-16 px-4 text-center">
              <p className="text-sm font-medium text-[var(--fg-secondary)]">
                No matching transactions
              </p>
              <p className="text-xs text-[var(--fg-muted)] mt-1 mb-4">
                Try clearing filters, adding a new transaction, or importing a CSV file.
              </p>
              <Button
                size="sm"
                onClick={() => {
                  setEditingTx(null);
                  setTxModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Add Transaction
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">
                    <th className="py-3 pl-5 pr-3 font-medium">Description</th>
                    <th className="py-3 px-3 font-medium hidden sm:table-cell">Category</th>
                    <th className="py-3 px-3 font-medium hidden md:table-cell">
                      <button
                        type="button"
                        onClick={() => toggleSort('date')}
                        className="inline-flex items-center gap-1 hover:text-[var(--fg-primary)] cursor-pointer"
                      >
                        Date <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-3 px-3 font-medium hidden sm:table-cell">Type</th>
                    <th className="py-3 px-3 font-medium text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('amount')}
                        className="inline-flex items-center gap-1 hover:text-[var(--fg-primary)] cursor-pointer"
                      >
                        Amount <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-3 pl-3 pr-5 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {paged.map((tx) => (
                    <tr
                      key={tx.id}
                      className="hover:bg-[var(--bg-elevated)]/50 transition-colors"
                    >
                      <td className="py-3.5 pl-5 pr-3">
                        <div className="flex items-center gap-3">
                          <CategoryIcon category={tx.category} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[var(--fg-primary)] truncate max-w-[200px] sm:max-w-[280px]">
                              {tx.description}
                            </p>
                            {tx.notes && (
                              <p className="text-[11px] text-[var(--fg-muted)] truncate max-w-[220px]">
                                {tx.notes}
                              </p>
                            )}
                            <p className="text-[11px] text-[var(--fg-muted)] sm:hidden">
                              {tx.category} · {formatDisplayDate(tx.transaction_date)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 hidden sm:table-cell">
                        <span className="inline-flex items-center rounded-lg bg-[var(--bg-elevated)] px-2.5 py-0.5 text-xs text-[var(--fg-secondary)] border border-[var(--border-subtle)]">
                          {tx.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 hidden md:table-cell text-xs text-[var(--fg-muted)] whitespace-nowrap">
                        {formatDisplayDate(tx.transaction_date)}
                      </td>
                      <td className="py-3.5 px-3 hidden sm:table-cell">
                        <span
                          className={cn(
                            'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize',
                            tx.type === 'income'
                              ? 'bg-emerald-500/12 text-emerald-500'
                              : 'bg-slate-500/12 text-[var(--fg-secondary)]'
                          )}
                        >
                          {tx.type}
                        </span>
                      </td>
                      <td
                        className={cn(
                          'py-3.5 px-3 text-right text-sm font-semibold tabular-nums whitespace-nowrap',
                          tx.type === 'income' ? 'text-emerald-500' : 'text-[var(--fg-primary)]'
                        )}
                      >
                        {formatCurrency(tx.amount_minor, currency, { type: tx.type })}
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTx(tx);
                              setTxModalOpen(true);
                            }}
                            aria-label={`Edit ${tx.description}`}
                            className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingTx(tx)}
                            aria-label={`Delete ${tx.description}`}
                            className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-[var(--fg-muted)] hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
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

          {/* Pagination */}
          {filtered.length > PAGE_SIZE && (
            <div className="flex items-center justify-between px-5 py-3 border-t border-[var(--border-subtle)] text-xs text-[var(--fg-muted)]">
              <span>
                Showing {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </Button>
                <span className="px-2 tabular-nums">
                  {safePage} / {totalPages}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <TransactionModal
        open={txModalOpen}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        editingTransaction={editingTx}
      />

      <CsvImportModal open={importOpen} onClose={() => setImportOpen(false)} />

      <ConfirmDialog
        open={Boolean(deletingTx)}
        onClose={() => setDeletingTx(null)}
        onConfirm={handleConfirmDelete}
        title="Delete transaction?"
        description={
          deletingTx
            ? `This will permanently remove "${deletingTx.description}" (${formatCurrency(deletingTx.amount_minor, currency)}).`
            : ''
        }
        isLoading={isDeleting}
      />
    </AppShell>
  );
}

export default function TransactionsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg-canvas)]" />}>
      <TransactionsContent />
    </Suspense>
  );
}
