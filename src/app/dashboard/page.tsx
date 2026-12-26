'use client';

import { useMemo, useState } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { useFinance } from '@/components/providers/finance-provider';
import { SummaryCards } from '@/components/dashboard/summary-cards';
import { CashFlowChart } from '@/components/dashboard/cash-flow-chart';
import { SpendingDonut } from '@/components/dashboard/spending-donut';
import { RecentTransactions } from '@/components/dashboard/recent-transactions';
import { GoalsPreviewCard } from '@/components/dashboard/goals-preview-card';
import { TransactionModal } from '@/components/transactions/transaction-modal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DashboardSkeleton } from '@/components/ui/skeleton';
import {
  buildCashFlowSeries,
  buildCategoryBreakdown,
  calculateDashboardSummary,
  calculateGoalProgress,
  filterTransactionsByDateRange,
  resolveDateRange,
} from '@/lib/calculations';
import type { CashFlowView, Transaction, TransactionType } from '@/types/finance';

export default function DashboardPage() {
  const {
    isLoading,
    transactions,
    goals,
    contributions,
    dateRange,
    deleteTransaction,
  } = useFinance();

  const [cashFlowView, setCashFlowView] = useState<CashFlowView>('monthly');
  const [modalOpen, setModalOpen] = useState(false);
  const [quickType, setQuickType] = useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const range = useMemo(() => resolveDateRange(dateRange), [dateRange]);
  const summary = useMemo(
    () => calculateDashboardSummary(transactions, dateRange),
    [transactions, dateRange]
  );
  const cashFlowData = useMemo(
    () => buildCashFlowSeries(transactions, cashFlowView),
    [transactions, cashFlowView]
  );
  const periodTx = useMemo(
    () => filterTransactionsByDateRange(transactions, range.startDate, range.endDate),
    [transactions, range.startDate, range.endDate]
  );
  const categoryBreakdown = useMemo(
    () => buildCategoryBreakdown(periodTx, 'expense'),
    [periodTx]
  );
  const goalProgress = useMemo(
    () => goals.map((g) => calculateGoalProgress(g, contributions)),
    [goals, contributions]
  );

  const handleQuickAdd = (type: TransactionType) => {
    setEditingTx(null);
    setQuickType(type);
    setModalOpen(true);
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
    <AppShell showDateRange>
      {isLoading ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-5">
          <SummaryCards
            summary={summary}
            rangeLabel={range.label}
            onQuickAdd={handleQuickAdd}
          />

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-8">
              <CashFlowChart
                data={cashFlowData}
                view={cashFlowView}
                onViewChange={setCashFlowView}
              />
            </div>
            <div className="xl:col-span-4">
              <SpendingDonut
                items={categoryBreakdown}
                totalExpenseMinor={summary.periodExpenseMinor}
                rangeLabel={range.label}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-8">
              <RecentTransactions
                transactions={transactions}
                onEdit={(tx) => {
                  setEditingTx(tx);
                  setModalOpen(true);
                }}
                onDelete={(tx) => setDeletingTx(tx)}
              />
            </div>
            <div className="xl:col-span-4">
              <GoalsPreviewCard goals={goalProgress} />
            </div>
          </div>
        </div>
      )}

      <TransactionModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        editingTransaction={editingTx}
        defaultType={quickType}
      />

      <ConfirmDialog
        open={Boolean(deletingTx)}
        onClose={() => setDeletingTx(null)}
        onConfirm={handleConfirmDelete}
        title="Delete transaction?"
        description={
          deletingTx
            ? `This will permanently remove "${deletingTx.description}" from your records.`
            : ''
        }
        isLoading={isDeleting}
      />
    </AppShell>
  );
}
