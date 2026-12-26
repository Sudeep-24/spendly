'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Pencil,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/app-shell';
import { useFinance } from '@/components/providers/finance-provider';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Modal } from '@/components/ui/modal';
import { calculateGoalProgress } from '@/lib/calculations';
import { formatDisplayDate, getTodayISO, GOAL_COLORS } from '@/lib/constants';
import { CURRENCIES, formatCurrency, minorToInputString, parseAmountToMinor } from '@/lib/currency';
import { contributionFormSchema, savingsGoalFormSchema } from '@/lib/validation';
import { cn } from '@/lib/utils';
import type { SavingsGoal } from '@/types/finance';

export default function GoalsPage() {
  const {
    goals,
    contributions,
    currency,
    addGoal,
    updateGoal,
    deleteGoal,
    addContribution,
    deleteContribution,
  } = useFinance();

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('General');
  const [targetAmount, setTargetAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [color, setColor] = useState(GOAL_COLORS[0]);
  const [notes, setNotes] = useState('');
  const [goalError, setGoalError] = useState<string | null>(null);
  const [savingGoal, setSavingGoal] = useState(false);

  const [contribGoal, setContribGoal] = useState<SavingsGoal | null>(null);
  const [contribAmount, setContribAmount] = useState('');
  const [contribDate, setContribDate] = useState(getTodayISO());
  const [contribNote, setContribNote] = useState('');
  const [contribError, setContribError] = useState<string | null>(null);
  const [savingContrib, setSavingContrib] = useState(false);

  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);
  const [deletingGoal, setDeletingGoal] = useState<SavingsGoal | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const progressList = useMemo(
    () => goals.map((g) => calculateGoalProgress(g, contributions)),
    [goals, contributions]
  );

  const totals = useMemo(() => {
    const target = progressList.reduce((s, p) => s + p.goal.target_amount_minor, 0);
    const saved = progressList.reduce((s, p) => s + p.savedMinor, 0);
    const completed = progressList.filter((p) => p.goal.is_completed).length;
    return { target, saved, remaining: Math.max(0, target - saved), completed };
  }, [progressList]);

  const openCreate = () => {
    setEditingGoal(null);
    setName('');
    setCategory('General');
    setTargetAmount('');
    setTargetDate('');
    setColor(GOAL_COLORS[0]);
    setNotes('');
    setGoalError(null);
    setGoalModalOpen(true);
  };

  const openEdit = (g: SavingsGoal) => {
    setEditingGoal(g);
    setName(g.name);
    setCategory(g.category);
    setTargetAmount(minorToInputString(g.target_amount_minor));
    setTargetDate(g.target_date ?? '');
    setColor(g.color || GOAL_COLORS[0]);
    setNotes(g.notes ?? '');
    setGoalError(null);
    setGoalModalOpen(true);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    setGoalError(null);

    const parsed = savingsGoalFormSchema.safeParse({
      name,
      category,
      target_amount: targetAmount,
      target_date: targetDate,
      color,
      notes,
    });
    if (!parsed.success) {
      setGoalError(parsed.error.issues[0]?.message ?? 'Invalid goal fields.');
      return;
    }

    const minor = parseAmountToMinor(parsed.data.target_amount);
    if (!minor || minor <= 0) {
      setGoalError('Enter a valid positive target amount.');
      return;
    }

    setSavingGoal(true);
    try {
      const payload = {
        name: parsed.data.name,
        category: parsed.data.category,
        target_amount_minor: minor,
        target_date: parsed.data.target_date || null,
        color: parsed.data.color,
        notes: parsed.data.notes || null,
      };
      if (editingGoal) {
        await updateGoal(editingGoal.id, payload);
      } else {
        await addGoal(payload);
      }
      setGoalModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save goal.');
    } finally {
      setSavingGoal(false);
    }
  };

  const openContribute = (g: SavingsGoal) => {
    setContribGoal(g);
    setContribAmount('');
    setContribDate(getTodayISO());
    setContribNote('');
    setContribError(null);
  };

  const handleSaveContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribGoal) return;
    setContribError(null);

    const parsed = contributionFormSchema.safeParse({
      amount: contribAmount,
      contribution_date: contribDate,
      note: contribNote,
    });
    if (!parsed.success) {
      setContribError(parsed.error.issues[0]?.message ?? 'Invalid contribution.');
      return;
    }

    const minor = parseAmountToMinor(parsed.data.amount);
    if (!minor || minor <= 0) {
      setContribError('Enter a valid positive contribution amount.');
      return;
    }

    setSavingContrib(true);
    try {
      await addContribution({
        goal_id: contribGoal.id,
        amount_minor: minor,
        contribution_date: parsed.data.contribution_date,
        note: parsed.data.note || null,
      });
      setContribGoal(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not record contribution.');
    } finally {
      setSavingContrib(false);
    }
  };

  const handleDeleteGoal = async () => {
    if (!deletingGoal) return;
    setIsDeleting(true);
    try {
      await deleteGoal(deletingGoal.id);
      setDeletingGoal(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AppShell
      title="Savings Goals"
      subtitle="Build emergency funds, upgrades, and milestones with dedicated contribution tracking"
      headerActions={
        <Button variant="secondary" size="sm" onClick={openCreate} className="h-9">
          <Plus className="h-3.5 w-3.5" />
          New Goal
        </Button>
      }
    >
      <div className="space-y-5">
        {/* Calculation Rule Transparency Note */}
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.07] px-4 py-3 flex items-start gap-2.5 text-xs text-[var(--fg-secondary)]">
          <Info className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
          <p>
            <strong className="text-[var(--fg-primary)]">Calculation rule:</strong>{' '}
            Savings goal contributions are tracked separately from ordinary income and expenses so setting money aside does not artificially inflate spending or reduce income. Record a separate transaction only if money leaves your tracked cash balance to an external investment.
          </p>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="surface-card p-5">
            <p className="text-xs text-[var(--fg-muted)]">Total Saved Across Goals</p>
            <p className="text-2xl font-semibold tabular-nums text-emerald-500 mt-1">
              {formatCurrency(totals.saved, currency)}
            </p>
          </div>
          <div className="surface-card p-5">
            <p className="text-xs text-[var(--fg-muted)]">Combined Target</p>
            <p className="text-2xl font-semibold tabular-nums mt-1">
              {formatCurrency(totals.target, currency)}
            </p>
          </div>
          <div className="surface-card p-5">
            <p className="text-xs text-[var(--fg-muted)]">Remaining / Completed</p>
            <p className="text-2xl font-semibold tabular-nums mt-1">
              {formatCurrency(totals.remaining, currency, { showDecimals: false })}
              <span className="text-xs font-medium text-[var(--fg-muted)] ml-2">
                {totals.completed} completed
              </span>
            </p>
          </div>
        </div>

        {/* Goals Grid */}
        {progressList.length === 0 ? (
          <div className="surface-card py-16 px-4 text-center">
            <span className="mx-auto h-12 w-12 rounded-2xl bg-emerald-500/12 text-emerald-500 flex items-center justify-center mb-3">
              <Target className="h-5 w-5" />
            </span>
            <p className="text-sm font-semibold text-[var(--fg-primary)]">No savings goals yet</p>
            <p className="text-xs text-[var(--fg-muted)] mt-1 mb-4">
              Start with an Emergency Fund, Laptop Upgrade, Vacation, or Education goal.
            </p>
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Create Savings Goal
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {progressList.map((item) => {
              const expanded = expandedGoalId === item.goal.id;
              return (
                <div key={item.goal.id} className="surface-card p-5 flex flex-col gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: `${item.goal.color}20`,
                          color: item.goal.color,
                        }}
                      >
                        <Target className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-semibold text-[var(--fg-primary)] truncate">
                            {item.goal.name}
                          </h3>
                          {item.goal.is_completed && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 text-emerald-500 px-2 py-0.5 text-[10px] font-semibold shrink-0">
                              <CheckCircle2 className="h-3 w-3" /> Completed
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--fg-muted)]">
                          {item.goal.category}
                          {item.goal.target_date
                            ? ` · Target ${formatDisplayDate(item.goal.target_date)}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(item.goal)}
                        aria-label={`Edit ${item.goal.name}`}
                        className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingGoal(item.goal)}
                        aria-label={`Delete ${item.goal.name}`}
                        className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-[var(--fg-muted)] hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between text-sm tabular-nums">
                      <span className="font-semibold text-[var(--fg-primary)]">
                        {formatCurrency(item.savedMinor, currency)}
                        <span className="text-xs font-normal text-[var(--fg-muted)] ml-1.5">
                          saved
                        </span>
                      </span>
                      <span className="text-xs font-semibold" style={{ color: item.goal.color }}>
                        {item.percentage}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${item.progressWidth}%`,
                          backgroundColor: item.goal.color,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs tabular-nums text-[var(--fg-muted)]">
                      <span>Target: {formatCurrency(item.goal.target_amount_minor, currency)}</span>
                      <span>
                        {item.remainingMinor === 0
                          ? 'Target reached!'
                          : `${formatCurrency(item.remainingMinor, currency)} remaining`}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button size="sm" onClick={() => openContribute(item.goal)}>
                      <Plus className="h-3.5 w-3.5" />
                      Add Contribution
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        updateGoal(item.goal.id, { is_completed: !item.goal.is_completed })
                      }
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {item.goal.is_completed ? 'Reopen' : 'Mark Completed'}
                    </Button>
                    <button
                      type="button"
                      onClick={() => setExpandedGoalId(expanded ? null : item.goal.id)}
                      className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer"
                    >
                      {item.contributions.length} entr{item.contributions.length === 1 ? 'y' : 'ies'}
                      {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>
                  </div>

                  {/* Contributions History */}
                  {expanded && (
                    <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                      {item.contributions.length === 0 ? (
                        <p className="text-xs text-[var(--fg-muted)]">No contributions recorded yet.</p>
                      ) : (
                        item.contributions.map((c) => (
                          <div
                            key={c.id}
                            className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-[var(--fg-primary)] tabular-nums">
                                +{formatCurrency(c.amount_minor, currency)}
                              </p>
                              <p className="text-[11px] text-[var(--fg-muted)] truncate">
                                {formatDisplayDate(c.contribution_date)}
                                {c.note ? ` · ${c.note}` : ''}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => deleteContribution(c.id)}
                              aria-label="Delete contribution"
                              className="h-7 w-7 rounded-lg inline-flex items-center justify-center text-[var(--fg-muted)] hover:text-red-500 hover:bg-red-500/10 cursor-pointer shrink-0"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create/Edit Goal Modal */}
      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title={editingGoal ? 'Edit Savings Goal' : 'Create Savings Goal'}
        description="Set a realistic target and track contributions over time."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <div>
            <label htmlFor="goal-name" className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5">
              Goal Name
            </label>
            <input
              id="goal-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Emergency Fund"
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="goal-target" className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5">
                Target Amount ({currency})
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[var(--fg-muted)]">
                  {CURRENCIES[currency].symbol}
                </span>
                <input
                  id="goal-target"
                  type="text"
                  inputMode="decimal"
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  placeholder="100000"
                  className="w-full h-10 pl-8 pr-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm tabular-nums text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="goal-date" className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5">
                Target Date <span className="text-[var(--fg-muted)] font-normal">(optional)</span>
              </label>
              <input
                id="goal-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="goal-cat" className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5">
                Label
              </label>
              <input
                id="goal-cat"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Laptop, Vacation, Safety Net…"
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <span className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5">Accent</span>
              <div className="flex items-center gap-2 h-10">
                {GOAL_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    aria-label={`Select color ${c}`}
                    className={cn(
                      'h-6 w-6 rounded-full cursor-pointer transition-transform',
                      color === c && 'ring-2 ring-offset-2 ring-offset-[var(--bg-surface)] ring-white scale-110'
                    )}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="goal-notes" className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5">
              Notes <span className="text-[var(--fg-muted)] font-normal">(optional)</span>
            </label>
            <textarea
              id="goal-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none resize-none"
            />
          </div>

          {goalError && <p className="text-xs text-red-500">{goalError}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setGoalModalOpen(false)} disabled={savingGoal}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingGoal}>
              {savingGoal ? 'Saving…' : editingGoal ? 'Save Changes' : 'Create Goal'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Contribution Modal */}
      <Modal
        open={Boolean(contribGoal)}
        onClose={() => setContribGoal(null)}
        title="Record Contribution"
        description={contribGoal ? `Adding to "${contribGoal.name}"` : ''}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSaveContribution} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="contrib-amount" className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5">
                Amount ({currency})
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[var(--fg-muted)]">
                  {CURRENCIES[currency].symbol}
                </span>
                <input
                  id="contrib-amount"
                  type="text"
                  inputMode="decimal"
                  value={contribAmount}
                  onChange={(e) => setContribAmount(e.target.value)}
                  placeholder="5000"
                  className="w-full h-10 pl-8 pr-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm tabular-nums text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="contrib-date" className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5">
                Date
              </label>
              <input
                id="contrib-date"
                type="date"
                value={contribDate}
                onChange={(e) => setContribDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="contrib-note" className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5">
              Note <span className="text-[var(--fg-muted)] font-normal">(optional)</span>
            </label>
            <input
              id="contrib-note"
              type="text"
              value={contribNote}
              onChange={(e) => setContribNote(e.target.value)}
              placeholder="e.g., Monthly transfer"
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {contribError && <p className="text-xs text-red-500">{contribError}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setContribGoal(null)} disabled={savingContrib}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingContrib}>
              {savingContrib ? 'Saving…' : 'Record Contribution'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingGoal)}
        onClose={() => setDeletingGoal(null)}
        onConfirm={handleDeleteGoal}
        title="Delete savings goal?"
        description={
          deletingGoal
            ? `Delete "${deletingGoal.name}" and its contribution history?`
            : ''
        }
        isLoading={isDeleting}
      />
    </AppShell>
  );
}
