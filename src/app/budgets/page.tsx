'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/app-shell';
import { useFinance } from '@/components/providers/finance-provider';
import { Button } from '@/components/ui/button';
import { CategoryIcon } from '@/components/ui/category-icon';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Modal } from '@/components/ui/modal';
import { calculateBudgetUsage } from '@/lib/calculations';
import {
  EXPENSE_CATEGORY_NAMES,
  formatMonthLabel,
  getCurrentMonthKey,
  shiftMonthKey,
} from '@/lib/constants';
import { CURRENCIES, formatCurrency, minorToInputString, parseAmountToMinor } from '@/lib/currency';
import { budgetFormSchema } from '@/lib/validation';
import { cn } from '@/lib/utils';
import type { Budget } from '@/types/finance';

export default function BudgetsPage() {
  const { budgets, transactions, currency, upsertBudget, deleteBudget } = useFinance();
  const [monthKey, setMonthKey] = useState(() => getCurrentMonthKey());

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [category, setCategory] = useState(EXPENSE_CATEGORY_NAMES[0]);
  const [limit, setLimit] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Budget | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const usages = useMemo(
    () => calculateBudgetUsage(budgets, transactions, monthKey),
    [budgets, transactions, monthKey]
  );

  const totals = useMemo(() => {
    const budgeted = usages.reduce((s, u) => s + u.budget.limit_minor, 0);
    const spent = usages.reduce((s, u) => s + u.spentMinor, 0);
    const remaining = budgeted - spent;
    const pct = budgeted > 0 ? Math.round((spent / budgeted) * 1000) / 10 : 0;
    return { budgeted, spent, remaining, pct };
  }, [usages]);

  const openCreate = () => {
    setEditing(null);
    setCategory(EXPENSE_CATEGORY_NAMES[0]);
    setLimit('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (b: Budget) => {
    setEditing(b);
    setCategory(b.category);
    setLimit(minorToInputString(b.limit_minor));
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsed = budgetFormSchema.safeParse({
      category,
      month: monthKey,
      limit,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Invalid budget details.');
      return;
    }

    const limitMinor = parseAmountToMinor(parsed.data.limit);
    if (!limitMinor || limitMinor <= 0) {
      setFormError('Enter a valid positive limit.');
      return;
    }

    setSaving(true);
    try {
      await upsertBudget({
        category: parsed.data.category,
        month: monthKey,
        limit_minor: limitMinor,
      });
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save budget.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setIsDeleting(true);
    try {
      await deleteBudget(deleting.id);
      setDeleting(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AppShell
      title="Budget Planner"
      subtitle="Track monthly spending limits by category against actual expenses"
      headerActions={
        <Button variant="secondary" size="sm" onClick={openCreate} className="h-9">
          <Plus className="h-3.5 w-3.5" />
          New Budget
        </Button>
      }
    >
      <div className="space-y-5">
        {/* Month Navigator */}
        <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMonthKey((m) => shiftMonthKey(m, -1))}
              aria-label="Previous month"
              className="h-9 w-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-center hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="min-w-[160px] text-center">
              <p className="text-sm font-semibold text-[var(--fg-primary)]">
                {formatMonthLabel(monthKey)}
              </p>
              <p className="text-[11px] text-[var(--fg-muted)]">{usages.length} active budget{usages.length === 1 ? '' : 's'}</p>
            </div>
            <button
              type="button"
              onClick={() => setMonthKey((m) => shiftMonthKey(m, 1))}
              aria-label="Next month"
              className="h-9 w-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-center hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <Button variant="ghost" size="sm" onClick={() => setMonthKey(getCurrentMonthKey())}>
            Current Month
          </Button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="surface-card p-5">
            <p className="text-xs text-[var(--fg-muted)]">Total Budgeted</p>
            <p className="text-2xl font-semibold tabular-nums mt-1">
              {formatCurrency(totals.budgeted, currency)}
            </p>
          </div>
          <div className="surface-card p-5">
            <p className="text-xs text-[var(--fg-muted)]">Spent Against Budgets</p>
            <p className="text-2xl font-semibold tabular-nums mt-1">
              {formatCurrency(totals.spent, currency)}
              <span className="text-xs font-medium text-[var(--fg-muted)] ml-2">
                ({totals.pct}%)
              </span>
            </p>
          </div>
          <div className="surface-card p-5">
            <p className="text-xs text-[var(--fg-muted)]">Remaining Allowance</p>
            <p
              className={cn(
                'text-2xl font-semibold tabular-nums mt-1',
                totals.remaining < 0 ? 'text-red-500' : 'text-emerald-500'
              )}
            >
              {formatCurrency(totals.remaining, currency, { signed: totals.remaining < 0 })}
            </p>
          </div>
        </div>

        {/* Budget Cards */}
        {usages.length === 0 ? (
          <div className="surface-card py-16 px-4 text-center">
            <span className="mx-auto h-12 w-12 rounded-2xl bg-emerald-500/12 text-emerald-500 flex items-center justify-center mb-3">
              <Wallet className="h-5 w-5" />
            </span>
            <p className="text-sm font-semibold text-[var(--fg-primary)]">
              No budgets set for {formatMonthLabel(monthKey)}
            </p>
            <p className="text-xs text-[var(--fg-muted)] mt-1 mb-4 max-w-sm mx-auto">
              Create category budgets to automatically track your monthly spending and receive early limit warnings.
            </p>
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Create Budget
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {usages.map((u) => {
              const barColor =
                u.status === 'over'
                  ? 'bg-red-500'
                  : u.status === 'approaching'
                  ? 'bg-amber-500'
                  : 'bg-emerald-500';

              return (
                <div key={u.budget.id} className="surface-card p-5 flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <CategoryIcon category={u.budget.category} />
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[var(--fg-primary)] truncate">
                          {u.budget.category}
                        </h3>
                        <p className="text-[11px] text-[var(--fg-muted)]">
                          {u.matchingTransactions} expense{u.matchingTransactions === 1 ? '' : 's'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(u.budget)}
                        aria-label={`Edit ${u.budget.category} budget`}
                        className="h-7 w-7 rounded-lg inline-flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(u.budget)}
                        aria-label={`Delete ${u.budget.category} budget`}
                        className="h-7 w-7 rounded-lg inline-flex items-center justify-center text-[var(--fg-muted)] hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                        u.status === 'over' && 'bg-red-500/12 text-red-500',
                        u.status === 'approaching' && 'bg-amber-500/12 text-amber-500',
                        u.status === 'normal' && 'bg-emerald-500/12 text-emerald-500'
                      )}
                    >
                      {u.status === 'over' ? (
                        <>
                          <AlertTriangle className="h-3 w-3" /> Over Budget
                        </>
                      ) : u.status === 'approaching' ? (
                        <>
                          <AlertTriangle className="h-3 w-3" /> Approaching Limit
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3 w-3" /> Normal
                        </>
                      )}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between text-xs tabular-nums">
                      <span className="font-semibold text-[var(--fg-primary)]">
                        {formatCurrency(u.spentMinor, currency)} spent
                      </span>
                      <span className="text-[var(--fg-muted)]">{u.percentageUsed}%</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                      <div
                        className={cn('h-full rounded-full transition-all duration-300', barColor)}
                        style={{ width: `${u.progressWidth}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] tabular-nums text-[var(--fg-muted)]">
                      <span>Limit: {formatCurrency(u.budget.limit_minor, currency)}</span>
                      <span className={u.remainingMinor < 0 ? 'text-red-500 font-medium' : ''}>
                        {u.remainingMinor < 0
                          ? `Over by ${formatCurrency(Math.abs(u.remainingMinor), currency)}`
                          : `${formatCurrency(u.remainingMinor, currency)} left`}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add/Edit Budget Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Monthly Budget' : 'Set Monthly Budget'}
        description={`For ${formatMonthLabel(monthKey)}. Usage is calculated automatically from matching expenses.`}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="budget-category" className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5">
              Category
            </label>
            <select
              id="budget-category"
              value={category}
              disabled={Boolean(editing)}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] disabled:opacity-70 focus:border-emerald-500 focus:outline-none"
            >
              {EXPENSE_CATEGORY_NAMES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="budget-limit" className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5">
              Monthly Limit ({currency})
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[var(--fg-muted)]">
                {CURRENCIES[currency].symbol}
              </span>
              <input
                id="budget-limit"
                type="text"
                inputMode="decimal"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
                placeholder="10000.00"
                className="w-full h-10 pl-8 pr-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm tabular-nums text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {formError && <p className="text-xs text-red-500">{formError}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save Budget'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Remove budget?"
        description={
          deleting
            ? `Remove the ${deleting.category} budget for ${formatMonthLabel(deleting.month)}? Transactions will not be deleted.`
            : ''
        }
        confirmLabel="Remove"
        isLoading={isDeleting}
      />
    </AppShell>
  );
}
