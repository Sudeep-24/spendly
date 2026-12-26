import { getCategoryColor, getCurrentMonthKey, shiftMonthKey } from './constants';
import { formatCurrency, minorToMajorNumber } from './currency';
import type {
  Budget,
  BudgetStatus,
  BudgetUsage,
  CashFlowPoint,
  CashFlowView,
  Category,
  CategoryBreakdownItem,
  CurrencyCode,
  DashboardSummary,
  DateRangePreset,
  GoalProgress,
  InsightItem,
  MonthlyReport,
  PeriodTotals,
  SavingsContribution,
  SavingsGoal,
  Transaction,
} from '@/types/finance';

function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthBounds(monthKey: string): { startDate: string; endDate: string } {
  const [y, m] = monthKey.split('-').map(Number);
  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 0);
  return {
    startDate: toISODate(start),
    endDate: toISODate(end),
  };
}

export function resolveDateRange(
  preset: DateRangePreset,
  referenceDate = new Date()
): { startDate: string; endDate: string; prevStartDate: string | null; prevEndDate: string | null; label: string } {
  const y = referenceDate.getFullYear();
  const m = referenceDate.getMonth();

  switch (preset) {
    case 'this_month': {
      const start = new Date(y, m, 1);
      const end = new Date(y, m + 1, 0);
      const prevStart = new Date(y, m - 1, 1);
      const prevEnd = new Date(y, m, 0);
      return {
        startDate: toISODate(start),
        endDate: toISODate(end),
        prevStartDate: toISODate(prevStart),
        prevEndDate: toISODate(prevEnd),
        label: start.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
      };
    }
    case 'last_month': {
      const start = new Date(y, m - 1, 1);
      const end = new Date(y, m, 0);
      const prevStart = new Date(y, m - 2, 1);
      const prevEnd = new Date(y, m - 1, 0);
      return {
        startDate: toISODate(start),
        endDate: toISODate(end),
        prevStartDate: toISODate(prevStart),
        prevEndDate: toISODate(prevEnd),
        label: start.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
      };
    }
    case 'last_3_months': {
      const start = new Date(y, m - 2, 1);
      const end = new Date(y, m + 1, 0);
      const prevStart = new Date(y, m - 5, 1);
      const prevEnd = new Date(y, m - 2, 0);
      return {
        startDate: toISODate(start),
        endDate: toISODate(end),
        prevStartDate: toISODate(prevStart),
        prevEndDate: toISODate(prevEnd),
        label: 'Last 3 Months',
      };
    }
    case 'last_6_months': {
      const start = new Date(y, m - 5, 1);
      const end = new Date(y, m + 1, 0);
      const prevStart = new Date(y, m - 11, 1);
      const prevEnd = new Date(y, m - 5, 0);
      return {
        startDate: toISODate(start),
        endDate: toISODate(end),
        prevStartDate: toISODate(prevStart),
        prevEndDate: toISODate(prevEnd),
        label: 'Last 6 Months',
      };
    }
    case 'this_year': {
      const start = new Date(y, 0, 1);
      const end = new Date(y, 11, 31);
      const prevStart = new Date(y - 1, 0, 1);
      const prevEnd = new Date(y - 1, 11, 31);
      return {
        startDate: toISODate(start),
        endDate: toISODate(end),
        prevStartDate: toISODate(prevStart),
        prevEndDate: toISODate(prevEnd),
        label: `Year ${y}`,
      };
    }
    case 'all_time':
    default: {
      return {
        startDate: '1970-01-01',
        endDate: '2999-12-31',
        prevStartDate: null,
        prevEndDate: null,
        label: 'All Time',
      };
    }
  }
}

export function filterTransactionsByDateRange(
  transactions: Transaction[],
  startDate: string,
  endDate: string
): Transaction[] {
  return transactions.filter(
    (t) => t.transaction_date >= startDate && t.transaction_date <= endDate
  );
}

/**
 * Computes net all-time balance from all income and expense transactions in exact minor units.
 */
export function calculateBalanceMinor(transactions: Transaction[]): number {
  let balance = 0;
  for (const t of transactions) {
    balance += t.type === 'income' ? t.amount_minor : -t.amount_minor;
  }
  return balance;
}

/**
 * Computes income, expense, and net savings totals inside [startDate, endDate].
 */
export function calculatePeriodTotals(
  transactions: Transaction[],
  startDate: string,
  endDate: string
): PeriodTotals {
  let incomeMinor = 0;
  let expenseMinor = 0;
  let transactionCount = 0;

  for (const t of transactions) {
    if (t.transaction_date >= startDate && t.transaction_date <= endDate) {
      if (t.type === 'income') {
        incomeMinor += t.amount_minor;
      } else {
        expenseMinor += t.amount_minor;
      }
      transactionCount += 1;
    }
  }

  return {
    incomeMinor,
    expenseMinor,
    netMinor: incomeMinor - expenseMinor,
    transactionCount,
  };
}

/**
 * Returns percentage change from previous to current, rounded to 1 decimal.
 * Returns null whenever previous is 0 (or unavailable) to avoid misleading infinite/100% figures.
 */
export function calculatePercentageChange(
  currentMinor: number,
  previousMinor: number | null
): number | null {
  if (previousMinor === null || previousMinor === 0) return null;
  const pct = ((currentMinor - previousMinor) / Math.abs(previousMinor)) * 100;
  if (!Number.isFinite(pct)) return null;
  return Math.round(pct * 10) / 10;
}

export function calculateSavingsRate(incomeMinor: number, expenseMinor: number): number | null {
  if (incomeMinor <= 0) return null;
  const rate = ((incomeMinor - expenseMinor) / incomeMinor) * 100;
  return Math.round(rate * 10) / 10;
}

export function calculateDashboardSummary(
  transactions: Transaction[],
  preset: DateRangePreset,
  referenceDate = new Date()
): DashboardSummary {
  const { startDate, endDate, prevStartDate, prevEndDate } = resolveDateRange(preset, referenceDate);
  const totalBalanceMinor = calculateBalanceMinor(transactions);
  const current = calculatePeriodTotals(transactions, startDate, endDate);
  const previous =
    prevStartDate && prevEndDate
      ? calculatePeriodTotals(transactions, prevStartDate, prevEndDate)
      : null;

  const previousPeriodHasData = Boolean(previous && previous.transactionCount > 0);

  // Build 6-month cumulative balance sparkline
  const refMonth = getCurrentMonthKey(referenceDate);
  const sparkline: DashboardSummary['sparkline'] = [];
  for (let i = 5; i >= 0; i--) {
    const mKey = shiftMonthKey(refMonth, -i);
    const bounds = getMonthBounds(mKey);
    const mTotals = calculatePeriodTotals(transactions, bounds.startDate, bounds.endDate);
    const runningBalance = calculateBalanceMinor(
      transactions.filter((t) => t.transaction_date <= bounds.endDate)
    );
    const [yy, mm] = mKey.split('-').map(Number);
    const label = new Date(yy, mm - 1, 1).toLocaleDateString('en-IN', { month: 'short' });
    sparkline.push({
      label,
      balanceMinor: runningBalance,
      incomeMinor: mTotals.incomeMinor,
      expenseMinor: mTotals.expenseMinor,
    });
  }

  return {
    totalBalanceMinor,
    periodIncomeMinor: current.incomeMinor,
    periodExpenseMinor: current.expenseMinor,
    netSavingsMinor: current.netMinor,
    savingsRate: calculateSavingsRate(current.incomeMinor, current.expenseMinor),
    incomeChangePct: previousPeriodHasData
      ? calculatePercentageChange(current.incomeMinor, previous!.incomeMinor)
      : null,
    expenseChangePct: previousPeriodHasData
      ? calculatePercentageChange(current.expenseMinor, previous!.expenseMinor)
      : null,
    netChangePct: previousPeriodHasData
      ? calculatePercentageChange(current.netMinor, previous!.netMinor)
      : null,
    previousPeriodHasData,
    hasAnyTransactions: transactions.length > 0,
    sparkline,
  };
}

/**
 * Generates cash flow chart points for Weekly (last 8 weeks), Monthly (last 6 months), or Yearly (12 months).
 */
export function buildCashFlowSeries(
  transactions: Transaction[],
  view: CashFlowView,
  referenceDate = new Date()
): CashFlowPoint[] {
  const points: CashFlowPoint[] = [];

  if (view === 'weekly') {
    // Last 8 weeks ending on referenceDate's week
    const end = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
    for (let i = 7; i >= 0; i--) {
      const wEnd = new Date(end);
      wEnd.setDate(end.getDate() - i * 7);
      const wStart = new Date(wEnd);
      wStart.setDate(wEnd.getDate() - 6);
      const startStr = toISODate(wStart);
      const endStr = toISODate(wEnd);
      const totals = calculatePeriodTotals(transactions, startStr, endStr);
      const label = wStart.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      points.push({
        label,
        dateKey: startStr,
        incomeMinor: totals.incomeMinor,
        expenseMinor: totals.expenseMinor,
        netMinor: totals.netMinor,
        income: minorToMajorNumber(totals.incomeMinor),
        expense: minorToMajorNumber(totals.expenseMinor),
        net: minorToMajorNumber(totals.netMinor),
      });
    }
    return points;
  }

  const monthCount = view === 'monthly' ? 6 : 12;
  const refMonth = getCurrentMonthKey(referenceDate);

  for (let i = monthCount - 1; i >= 0; i--) {
    const mKey = shiftMonthKey(refMonth, -i);
    const { startDate, endDate } = getMonthBounds(mKey);
    const totals = calculatePeriodTotals(transactions, startDate, endDate);
    const [yy, mm] = mKey.split('-').map(Number);
    const label = new Date(yy, mm - 1, 1).toLocaleDateString('en-IN', { month: 'short' });
    points.push({
      label,
      dateKey: mKey,
      incomeMinor: totals.incomeMinor,
      expenseMinor: totals.expenseMinor,
      netMinor: totals.netMinor,
      income: minorToMajorNumber(totals.incomeMinor),
      expense: minorToMajorNumber(totals.expenseMinor),
      net: minorToMajorNumber(totals.netMinor),
    });
  }

  return points;
}

/**
 * Computes spending (or income) breakdown by category sorted descending by amount.
 */
export function buildCategoryBreakdown(
  transactions: Transaction[],
  type: 'expense' | 'income' = 'expense',
  customCategories?: Category[]
): CategoryBreakdownItem[] {
  const map = new Map<string, { amountMinor: number; count: number }>();
  let totalMinor = 0;

  for (const t of transactions) {
    if (t.type !== type) continue;
    const cat = t.category.trim() || 'Other';
    const prev = map.get(cat) ?? { amountMinor: 0, count: 0 };
    map.set(cat, {
      amountMinor: prev.amountMinor + t.amount_minor,
      count: prev.count + 1,
    });
    totalMinor += t.amount_minor;
  }

  if (totalMinor === 0) return [];

  return Array.from(map.entries())
    .map(([category, info]) => ({
      category,
      color: getCategoryColor(category, customCategories),
      amountMinor: info.amountMinor,
      amount: minorToMajorNumber(info.amountMinor),
      percentage: Math.round((info.amountMinor / totalMinor) * 1000) / 10,
      count: info.count,
    }))
    .sort((a, b) => b.amountMinor - a.amountMinor);
}

/**
 * Evaluates monthly budgets against matching expense transactions for the budget's month.
 * Normal: < 80% | Approaching: 80% - 100% | Over: > 100%
 */
export function calculateBudgetUsage(
  budgets: Budget[],
  transactions: Transaction[],
  monthKey: string
): BudgetUsage[] {
  const { startDate, endDate } = getMonthBounds(monthKey);
  const monthExpenses = transactions.filter(
    (t) =>
      t.type === 'expense' &&
      t.transaction_date >= startDate &&
      t.transaction_date <= endDate
  );

  return budgets
    .filter((b) => b.month === monthKey)
    .map((budget) => {
      const targetCat = budget.category.trim().toLowerCase();
      let spentMinor = 0;
      let matchingTransactions = 0;

      for (const t of monthExpenses) {
        if (t.category.trim().toLowerCase() === targetCat) {
          spentMinor += t.amount_minor;
          matchingTransactions += 1;
        }
      }

      const remainingMinor = budget.limit_minor - spentMinor;
      const percentageUsed =
        budget.limit_minor > 0
          ? Math.round((spentMinor / budget.limit_minor) * 1000) / 10
          : 0;

      let status: BudgetStatus = 'normal';
      if (spentMinor > budget.limit_minor) {
        status = 'over';
      } else if (percentageUsed >= 80) {
        status = 'approaching';
      }

      return {
        budget,
        spentMinor,
        remainingMinor,
        percentageUsed,
        progressWidth: Math.min(100, Math.max(0, percentageUsed)),
        status,
        matchingTransactions,
      };
    })
    .sort((a, b) => b.percentageUsed - a.percentageUsed);
}

/**
 * Evaluates savings goal progress solely from savings_contributions (separate from ordinary cash flow).
 */
export function calculateGoalProgress(
  goal: SavingsGoal,
  contributions: SavingsContribution[]
): GoalProgress {
  const goalContribs = contributions
    .filter((c) => c.goal_id === goal.id)
    .sort((a, b) => b.contribution_date.localeCompare(a.contribution_date));

  const savedMinor = goalContribs.reduce((sum, c) => sum + c.amount_minor, 0);
  const remainingMinor = Math.max(0, goal.target_amount_minor - savedMinor);
  const percentage =
    goal.target_amount_minor > 0
      ? Math.round((savedMinor / goal.target_amount_minor) * 1000) / 10
      : 0;

  return {
    goal,
    savedMinor,
    remainingMinor,
    percentage,
    progressWidth: Math.min(100, Math.max(0, percentage)),
    isTargetReached: savedMinor >= goal.target_amount_minor,
    contributions: goalContribs,
  };
}

/**
 * Builds a monthly or custom-range financial report summary.
 */
export function calculateReport(
  transactions: Transaction[],
  startDate: string,
  endDate: string,
  label: string,
  customCategories?: Category[]
): MonthlyReport {
  const filtered = filterTransactionsByDateRange(transactions, startDate, endDate).sort((a, b) =>
    b.transaction_date.localeCompare(a.transaction_date)
  );
  const totals = calculatePeriodTotals(filtered, startDate, endDate);

  return {
    label,
    startDate,
    endDate,
    incomeMinor: totals.incomeMinor,
    expenseMinor: totals.expenseMinor,
    netMinor: totals.netMinor,
    savingsRate: calculateSavingsRate(totals.incomeMinor, totals.expenseMinor),
    transactionCount: totals.transactionCount,
    incomeByCategory: buildCategoryBreakdown(filtered, 'income', customCategories),
    expenseByCategory: buildCategoryBreakdown(filtered, 'expense', customCategories),
    transactions: filtered,
  };
}

/**
 * Generates strictly data-grounded financial insights. Never fabricates comparisons when prior data is missing.
 */
export function generateInsights(
  transactions: Transaction[],
  budgets: Budget[],
  monthKey: string,
  currency: CurrencyCode = 'INR'
): InsightItem[] {
  const insights: InsightItem[] = [];
  const { startDate, endDate } = getMonthBounds(monthKey);
  const prevMonthKey = shiftMonthKey(monthKey, -1);
  const prevBounds = getMonthBounds(prevMonthKey);

  const currentTotals = calculatePeriodTotals(transactions, startDate, endDate);
  const prevTotals = calculatePeriodTotals(transactions, prevBounds.startDate, prevBounds.endDate);
  const currentTx = filterTransactionsByDateRange(transactions, startDate, endDate);

  // 1. Month-over-month spending comparison
  if (currentTotals.expenseMinor > 0 && prevTotals.expenseMinor > 0) {
    const pct = calculatePercentageChange(currentTotals.expenseMinor, prevTotals.expenseMinor);
    if (pct !== null && Math.abs(pct) >= 1) {
      if (pct > 0) {
        insights.push({
          id: 'expense-mom-up',
          tone: 'warning',
          title: `Spending increased ${pct}% vs last month`,
          detail: `You spent ${formatCurrency(currentTotals.expenseMinor, currency)} compared with ${formatCurrency(prevTotals.expenseMinor, currency)} last month.`,
        });
      } else {
        insights.push({
          id: 'expense-mom-down',
          tone: 'positive',
          title: `Spending dropped ${Math.abs(pct)}% vs last month`,
          detail: `You saved ${formatCurrency(prevTotals.expenseMinor - currentTotals.expenseMinor, currency)} compared with last month's expenses.`,
        });
      }
    }
  }

  // 2. Highest spending category
  const breakdown = buildCategoryBreakdown(currentTx, 'expense');
  if (breakdown.length > 0) {
    const top = breakdown[0];
    insights.push({
      id: 'top-category',
      tone: 'neutral',
      title: `${top.category} is your highest spending category`,
      detail: `${formatCurrency(top.amountMinor, currency)} accounts for ${top.percentage}% of recorded expenses this month.`,
    });
  }

  // 3. Budget alerts
  const budgetUsages = calculateBudgetUsage(budgets, transactions, monthKey);
  for (const usage of budgetUsages) {
    if (usage.status === 'over') {
      insights.push({
        id: `budget-over-${usage.budget.id}`,
        tone: 'negative',
        title: `${usage.budget.category} budget exceeded`,
        detail: `Spent ${formatCurrency(usage.spentMinor, currency)} of ${formatCurrency(usage.budget.limit_minor, currency)} (${usage.percentageUsed}%).`,
      });
    } else if (usage.status === 'approaching') {
      insights.push({
        id: `budget-near-${usage.budget.id}`,
        tone: 'warning',
        title: `Approaching your ${usage.budget.category} budget`,
        detail: `${usage.percentageUsed}% used with ${formatCurrency(usage.remainingMinor, currency)} remaining this month.`,
      });
    }
  }

  // 4. Savings rate note
  const savingsRate = calculateSavingsRate(currentTotals.incomeMinor, currentTotals.expenseMinor);
  if (savingsRate !== null) {
    if (savingsRate >= 25) {
      insights.push({
        id: 'savings-rate-strong',
        tone: 'positive',
        title: `Strong ${savingsRate}% savings rate`,
        detail: `Net cash flow is ${formatCurrency(currentTotals.netMinor, currency)} after expenses for this month.`,
      });
    } else if (savingsRate < 0) {
      insights.push({
        id: 'savings-rate-negative',
        tone: 'negative',
        title: 'Expenses exceed income this month',
        detail: `Net cash flow is ${formatCurrency(currentTotals.netMinor, currency)}. Review top categories to rebalance.`,
      });
    }
  }

  return insights.slice(0, 6);
}
