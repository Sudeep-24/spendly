import { describe, expect, it } from 'vitest';
import {
  buildCashFlowSeries,
  buildCategoryBreakdown,
  calculateBalanceMinor,
  calculateBudgetUsage,
  calculateDashboardSummary,
  calculateGoalProgress,
  calculatePercentageChange,
  calculatePeriodTotals,
  calculateReport,
  calculateSavingsRate,
  generateInsights,
} from '@/lib/calculations';
import {
  formatCurrency,
  parseAmountToMinor,
  splitCurrencyParts,
} from '@/lib/currency';
import { isValidISODate, transactionFormSchema } from '@/lib/validation';
import type { Budget, SavingsContribution, SavingsGoal, Transaction } from '@/types/finance';

function makeTx(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: overrides.id ?? 'tx-1',
    user_id: 'u1',
    description: overrides.description ?? 'Test',
    amount_minor: overrides.amount_minor ?? 10000,
    type: overrides.type ?? 'expense',
    category: overrides.category ?? 'Food',
    transaction_date: overrides.transaction_date ?? '2026-12-10',
    notes: null,
    import_hash: null,
    created_at: '2026-12-10T00:00:00Z',
    updated_at: '2026-12-10T00:00:00Z',
  };
}

describe('currency minor-unit helpers', () => {
  it('parses decimal and Indian-grouped amounts without floating-point drift', () => {
    expect(parseAmountToMinor('19.99')).toBe(1999);
    expect(parseAmountToMinor('₹1,25,000.50')).toBe(12500050);
    expect(parseAmountToMinor('500')).toBe(50000);
    expect(parseAmountToMinor('0.5')).toBe(50);
    expect(parseAmountToMinor('99999999.99')).toBe(9999999999);
  });

  it('rejects invalid, negative, zero, and 3-decimal amounts by default', () => {
    expect(parseAmountToMinor('')).toBeNull();
    expect(parseAmountToMinor('abc')).toBeNull();
    expect(parseAmountToMinor('0')).toBeNull();
    expect(parseAmountToMinor('-150')).toBeNull();
    expect(parseAmountToMinor('12.345')).toBeNull();
    expect(parseAmountToMinor('Infinity')).toBeNull();
  });

  it('formats INR with Indian numbering system and splits decimals cleanly', () => {
    expect(formatCurrency(12843050, 'INR')).toBe('₹1,28,430.50');
    expect(formatCurrency(50000, 'INR', { type: 'income' })).toBe('+₹500.00');
    expect(formatCurrency(25050, 'INR', { type: 'expense' })).toBe('-₹250.50');
    expect(splitCurrencyParts(12843050, 'INR')).toEqual({
      main: '₹1,28,430',
      fraction: '.50',
    });
  });

  it('formats large compact INR amounts using k, L, and Cr', () => {
    expect(formatCurrency(25000000, 'INR', { compact: true })).toBe('₹2.5L');
    expect(formatCurrency(1000000000, 'INR', { compact: true })).toBe('₹1Cr');
  });
});

describe('balance, period totals, and edge cases', () => {
  it('handles zero transactions gracefully with null previous comparisons', () => {
    const summary = calculateDashboardSummary([], 'this_month', new Date(2026, 11, 20));
    expect(summary.totalBalanceMinor).toBe(0);
    expect(summary.periodIncomeMinor).toBe(0);
    expect(summary.periodExpenseMinor).toBe(0);
    expect(summary.netSavingsMinor).toBe(0);
    expect(summary.savingsRate).toBeNull();
    expect(summary.previousPeriodHasData).toBe(false);
    expect(summary.incomeChangePct).toBeNull();
    expect(summary.expenseChangePct).toBeNull();
    expect(summary.hasAnyTransactions).toBe(false);
  });

  it('computes exact balance with decimal minor units and large values', () => {
    const txs = [
      makeTx({ id: '1', type: 'income', amount_minor: 150000099 }), // ₹15,00,000.99
      makeTx({ id: '2', type: 'expense', amount_minor: 1999 }), // ₹19.99
      makeTx({ id: '3', type: 'expense', amount_minor: 2001 }), // ₹20.01
    ];
    expect(calculateBalanceMinor(txs)).toBe(149996099);
  });

  it('avoids misleading percentage changes when previous period is missing or zero', () => {
    expect(calculatePercentageChange(50000, null)).toBeNull();
    expect(calculatePercentageChange(50000, 0)).toBeNull();
    expect(calculatePercentageChange(120000, 100000)).toBe(20);
    expect(calculatePercentageChange(80000, 100000)).toBe(-20);
  });

  it('calculates savings rate safely', () => {
    expect(calculateSavingsRate(0, 50000)).toBeNull();
    expect(calculateSavingsRate(100000, 60000)).toBe(40);
    expect(calculateSavingsRate(100000, 125000)).toBe(-25);
  });

  it('computes period totals strictly inside start and end bounds', () => {
    const txs = [
      makeTx({ id: '1', transaction_date: '2026-11-30', type: 'income', amount_minor: 100000 }),
      makeTx({ id: '2', transaction_date: '2026-12-01', type: 'income', amount_minor: 500000 }),
      makeTx({ id: '3', transaction_date: '2026-12-31', type: 'expense', amount_minor: 120000 }),
      makeTx({ id: '4', transaction_date: '2027-01-01', type: 'expense', amount_minor: 90000 }),
    ];
    expect(calculatePeriodTotals(txs, '2026-12-01', '2026-12-31')).toEqual({
      incomeMinor: 500000,
      expenseMinor: 120000,
      netMinor: 380000,
      transactionCount: 2,
    });
  });

  it('builds weekly, monthly, and yearly cash flow series', () => {
    const txs = [
      makeTx({ id: '1', transaction_date: '2026-12-15', type: 'income', amount_minor: 100000 }),
      makeTx({ id: '2', transaction_date: '2026-12-16', type: 'expense', amount_minor: 40000 }),
    ];
    expect(buildCashFlowSeries(txs, 'weekly', new Date(2026, 11, 20))).toHaveLength(8);
    expect(buildCashFlowSeries(txs, 'monthly', new Date(2026, 11, 20))).toHaveLength(6);
    expect(buildCashFlowSeries(txs, 'yearly', new Date(2026, 11, 20))).toHaveLength(12);
  });
});

describe('budgets, warnings, goals, and reports', () => {
  it('classifies normal, approaching, and over-budget categories accurately', () => {
    const budgets: Budget[] = [
      { id: 'b1', user_id: 'u1', category: 'Food', month: '2026-12', limit_minor: 100000, created_at: '', updated_at: '' },
      { id: 'b2', user_id: 'u1', category: 'Transport', month: '2026-12', limit_minor: 100000, created_at: '', updated_at: '' },
      { id: 'b3', user_id: 'u1', category: 'Shopping', month: '2026-12', limit_minor: 100000, created_at: '', updated_at: '' },
    ];
    const txs: Transaction[] = [
      makeTx({ id: 't1', category: 'Food', amount_minor: 45000, transaction_date: '2026-12-05' }),
      makeTx({ id: 't2', category: 'Transport', amount_minor: 85000, transaction_date: '2026-12-06' }),
      makeTx({ id: 't3', category: 'Shopping', amount_minor: 125000, transaction_date: '2026-12-07' }),
      // Income in same category name should NEVER count toward expense budget
      makeTx({ id: 't4', type: 'income', category: 'Food', amount_minor: 999999, transaction_date: '2026-12-08' }),
      // Different month should NEVER count
      makeTx({ id: 't5', category: 'Food', amount_minor: 999999, transaction_date: '2026-11-08' }),
    ];

    const usages = calculateBudgetUsage(budgets, txs, '2026-12');
    const byCat = Object.fromEntries(usages.map((u) => [u.budget.category, u]));

    expect(byCat.Food.status).toBe('normal');
    expect(byCat.Food.percentageUsed).toBe(45);
    expect(byCat.Transport.status).toBe('approaching');
    expect(byCat.Transport.percentageUsed).toBe(85);
    expect(byCat.Shopping.status).toBe('over');
    expect(byCat.Shopping.remainingMinor).toBe(-25000);
    expect(byCat.Shopping.progressWidth).toBe(100);
  });

  it('tracks savings goal progress separately from ordinary transactions', () => {
    const goal: SavingsGoal = {
      id: 'g1',
      user_id: 'u1',
      name: 'Laptop',
      category: 'Tech',
      target_amount_minor: 10000000,
      target_date: null,
      color: '#10B981',
      is_completed: false,
      created_at: '',
      updated_at: '',
    };
    const contribs: SavingsContribution[] = [
      { id: 'c1', user_id: 'u1', goal_id: 'g1', amount_minor: 3500000, contribution_date: '2026-11-01', created_at: '' },
      { id: 'c2', user_id: 'u1', goal_id: 'g1', amount_minor: 2500000, contribution_date: '2026-12-01', created_at: '' },
      { id: 'c3', user_id: 'u1', goal_id: 'other', amount_minor: 9000000, contribution_date: '2026-12-02', created_at: '' },
    ];

    const progress = calculateGoalProgress(goal, contribs);
    expect(progress.savedMinor).toBe(6000000);
    expect(progress.remainingMinor).toBe(4000000);
    expect(progress.percentage).toBe(60);
    expect(progress.isTargetReached).toBe(false);
  });

  it('handles empty category breakdowns and builds accurate monthly reports', () => {
    expect(buildCategoryBreakdown([], 'expense')).toEqual([]);

    const txs = [
      makeTx({ id: '1', type: 'income', category: 'Salary', amount_minor: 9000000, transaction_date: '2026-12-01' }),
      makeTx({ id: '2', type: 'expense', category: 'Rent', amount_minor: 2000000, transaction_date: '2026-12-02' }),
      makeTx({ id: '3', type: 'expense', category: 'Food', amount_minor: 1000000, transaction_date: '2026-12-03' }),
    ];

    const report = calculateReport(txs, '2026-12-01', '2026-12-31', 'December 2026');
    expect(report.incomeMinor).toBe(9000000);
    expect(report.expenseMinor).toBe(3000000);
    expect(report.netMinor).toBe(6000000);
    expect(report.savingsRate).toBe(66.7);
    expect(report.expenseByCategory[0].category).toBe('Rent');

    const insights = generateInsights(txs, [], '2026-12', 'INR');
    // Should NOT fabricate a month-over-month spending comparison when Nov has no data
    expect(insights.some((i) => i.id.startsWith('expense-mom-'))).toBe(false);
    expect(insights.some((i) => i.id === 'top-category')).toBe(true);
  });
});

describe('date and form validation', () => {
  it('validates real calendar dates including leap years', () => {
    expect(isValidISODate('2026-12-26')).toBe(true);
    expect(isValidISODate('2024-02-29')).toBe(true);
    expect(isValidISODate('2026-02-29')).toBe(false);
    expect(isValidISODate('2026-13-01')).toBe(false);
    expect(isValidISODate('not-a-date')).toBe(false);
  });

  it('rejects invalid transaction form submissions', () => {
    const bad = transactionFormSchema.safeParse({
      description: '   ',
      amount: '-50',
      type: 'expense',
      category: 'Food',
      transaction_date: '2026-02-30',
      notes: '',
    });
    expect(bad.success).toBe(false);
  });
});
