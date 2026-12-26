'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { useFinance } from '@/components/providers/finance-provider';
import {
  EXPENSE_CATEGORY_NAMES,
  getTodayISO,
  INCOME_CATEGORY_NAMES,
} from '@/lib/constants';
import { CURRENCIES, minorToInputString, parseAmountToMinor } from '@/lib/currency';
import { transactionFormSchema } from '@/lib/validation';
import { cn } from '@/lib/utils';
import type { Transaction, TransactionType } from '@/types/finance';

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  editingTransaction?: Transaction | null;
  defaultType?: TransactionType;
}

export function TransactionModal({
  open,
  onClose,
  editingTransaction = null,
  defaultType = 'expense',
}: TransactionModalProps) {
  const { addTransaction, updateTransaction, currency } = useFinance();
  const symbol = CURRENCIES[currency].symbol;

  const [type, setType] = useState<TransactionType>(defaultType);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(
    defaultType === 'income' ? INCOME_CATEGORY_NAMES[0] : EXPENSE_CATEGORY_NAMES[0]
  );
  const [transactionDate, setTransactionDate] = useState(getTodayISO());
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    if (editingTransaction) {
      setType(editingTransaction.type);
      setDescription(editingTransaction.description);
      setAmount(minorToInputString(editingTransaction.amount_minor));
      setCategory(editingTransaction.category);
      setTransactionDate(editingTransaction.transaction_date);
      setNotes(editingTransaction.notes ?? '');
    } else {
      setType(defaultType);
      setDescription('');
      setAmount('');
      setCategory(
        defaultType === 'income' ? INCOME_CATEGORY_NAMES[0] : EXPENSE_CATEGORY_NAMES[0]
      );
      setTransactionDate(getTodayISO());
      setNotes('');
    }
  }, [open, editingTransaction, defaultType]);

  const categories = type === 'income' ? INCOME_CATEGORY_NAMES : EXPENSE_CATEGORY_NAMES;

  const handleTypeSwitch = (nextType: TransactionType) => {
    setType(nextType);
    const list = nextType === 'income' ? INCOME_CATEGORY_NAMES : EXPENSE_CATEGORY_NAMES;
    if (!list.includes(category)) {
      setCategory(list[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const parsed = transactionFormSchema.safeParse({
      description,
      amount,
      type,
      category,
      transaction_date: transactionDate,
      notes,
    });

    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    const amountMinor = parseAmountToMinor(parsed.data.amount);
    if (!amountMinor || amountMinor <= 0) {
      setFieldErrors({ amount: 'Enter a valid positive amount.' });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        description: parsed.data.description,
        amount_minor: amountMinor,
        type: parsed.data.type,
        category: parsed.data.category,
        transaction_date: parsed.data.transaction_date,
        notes: parsed.data.notes || null,
      };

      if (editingTransaction) {
        await updateTransaction(editingTransaction.id, payload);
      } else {
        await addTransaction(payload);
      }
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTransaction ? 'Edit Transaction' : 'Add Transaction'}
      description="Stored accurately in integer minor units for zero rounding errors."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Type Segmented Toggle */}
        <div
          className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
          role="group"
          aria-label="Transaction type"
        >
          <button
            type="button"
            onClick={() => handleTypeSwitch('expense')}
            className={cn(
              'h-9 rounded-lg text-sm font-medium transition-all cursor-pointer',
              type === 'expense'
                ? 'bg-[var(--bg-surface)] text-[var(--fg-primary)] shadow-sm border border-[var(--border-subtle)]'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
            )}
          >
            Expense
          </button>
          <button
            type="button"
            onClick={() => handleTypeSwitch('income')}
            className={cn(
              'h-9 rounded-lg text-sm font-medium transition-all cursor-pointer',
              type === 'income'
                ? 'bg-emerald-500 text-slate-950 font-semibold shadow-sm'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
            )}
          >
            Income
          </button>
        </div>

        {/* Description */}
        <div>
          <label
            htmlFor="tx-description"
            className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5"
          >
            Description
          </label>
          <input
            id="tx-description"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={type === 'income' ? 'e.g., Monthly Salary' : 'e.g., BigBasket Groceries'}
            className="w-full h-10 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-emerald-500 focus:outline-none"
          />
          {fieldErrors.description && (
            <p className="text-xs text-red-500 mt-1">{fieldErrors.description}</p>
          )}
        </div>

        {/* Amount + Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="tx-amount"
              className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5"
            >
              Amount ({currency})
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[var(--fg-muted)] font-medium">
                {symbol}
              </span>
              <input
                id="tx-amount"
                type="text"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full h-10 pl-8 pr-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm tabular-nums text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-emerald-500 focus:outline-none"
              />
            </div>
            {fieldErrors.amount && (
              <p className="text-xs text-red-500 mt-1">{fieldErrors.amount}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="tx-date"
              className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5"
            >
              Date
            </label>
            <input
              id="tx-date"
              type="date"
              value={transactionDate}
              onChange={(e) => setTransactionDate(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none"
            />
            {fieldErrors.transaction_date && (
              <p className="text-xs text-red-500 mt-1">{fieldErrors.transaction_date}</p>
            )}
          </div>
        </div>

        {/* Category */}
        <div>
          <label
            htmlFor="tx-category"
            className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5"
          >
            Category
          </label>
          <select
            id="tx-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full h-10 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
            {!categories.includes(category) && (
              <option value={category}>{category}</option>
            )}
          </select>
          {fieldErrors.category && (
            <p className="text-xs text-red-500 mt-1">{fieldErrors.category}</p>
          )}
        </div>

        {/* Notes */}
        <div>
          <label
            htmlFor="tx-notes"
            className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5"
          >
            Notes <span className="text-[var(--fg-muted)] font-normal">(optional)</span>
          </label>
          <textarea
            id="tx-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add context, invoice number, or memo…"
            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-emerald-500 focus:outline-none resize-none"
          />
          {fieldErrors.notes && (
            <p className="text-xs text-red-500 mt-1">{fieldErrors.notes}</p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting
              ? 'Saving…'
              : editingTransaction
              ? 'Save Changes'
              : `Add ${type === 'income' ? 'Income' : 'Expense'}`}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
