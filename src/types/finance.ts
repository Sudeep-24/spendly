export type TransactionType = 'income' | 'expense';
export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';
export type ThemeMode = 'light' | 'dark' | 'system';
export type CashFlowView = 'weekly' | 'monthly' | 'yearly';
export type BudgetStatus = 'normal' | 'approaching' | 'over';
export type DateRangePreset = 'this_month' | 'last_month' | 'last_3_months' | 'last_6_months' | 'this_year' | 'all_time';

export interface UserProfile {
  id: string;
  email: string | null;
  display_name: string;
  currency: CurrencyCode;
  theme: ThemeMode;
  created_at?: string;
  updated_at?: string;
}

export interface Category {
  id: string;
  user_id: string | null;
  name: string;
  slug: string;
  type: 'income' | 'expense' | 'both';
  color: string;
  icon: string;
  is_system: boolean;
}

export interface Transaction {
  id: string;
  user_id: string;
  description: string;
  amount_minor: number; // Exact integer minor units (e.g., paise for INR)
  type: TransactionType;
  category: string;
  category_id?: string | null;
  transaction_date: string; // YYYY-MM-DD
  notes?: string | null;
  import_hash?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Budget {
  id: string;
  user_id: string;
  category: string;
  month: string; // YYYY-MM
  limit_minor: number;
  created_at: string;
  updated_at: string;
}

export interface SavingsGoal {
  id: string;
  user_id: string;
  name: string;
  category: string;
  target_amount_minor: number;
  target_date: string | null; // YYYY-MM-DD
  color: string;
  is_completed: boolean;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface SavingsContribution {
  id: string;
  user_id: string;
  goal_id: string;
  amount_minor: number;
  contribution_date: string; // YYYY-MM-DD
  note?: string | null;
  created_at: string;
}

export interface PeriodTotals {
  incomeMinor: number;
  expenseMinor: number;
  netMinor: number;
  transactionCount: number;
}

export interface DashboardSummary {
  totalBalanceMinor: number;
  periodIncomeMinor: number;
  periodExpenseMinor: number;
  netSavingsMinor: number;
  savingsRate: number | null; // percentage 0..100 (can be negative if expenses > income), null if income === 0
  incomeChangePct: number | null;
  expenseChangePct: number | null;
  netChangePct: number | null;
  previousPeriodHasData: boolean;
  hasAnyTransactions: boolean;
  sparkline: { label: string; balanceMinor: number; incomeMinor: number; expenseMinor: number }[];
}

export interface CashFlowPoint {
  label: string;
  dateKey: string;
  incomeMinor: number;
  expenseMinor: number;
  netMinor: number;
  income: number;
  expense: number;
  net: number;
}

export interface CategoryBreakdownItem {
  category: string;
  color: string;
  amountMinor: number;
  amount: number;
  percentage: number;
  count: number;
}

export interface BudgetUsage {
  budget: Budget;
  spentMinor: number;
  remainingMinor: number; // Negative when over budget
  percentageUsed: number;
  progressWidth: number; // Clamped 0..100 for bar
  status: BudgetStatus;
  matchingTransactions: number;
}

export interface GoalProgress {
  goal: SavingsGoal;
  savedMinor: number;
  remainingMinor: number; // 0 when met/exceeded
  percentage: number; // Unclamped
  progressWidth: number; // Clamped 0..100
  isTargetReached: boolean;
  contributions: SavingsContribution[];
}

export interface MonthlyReport {
  label: string;
  startDate: string;
  endDate: string;
  incomeMinor: number;
  expenseMinor: number;
  netMinor: number;
  savingsRate: number | null;
  transactionCount: number;
  incomeByCategory: CategoryBreakdownItem[];
  expenseByCategory: CategoryBreakdownItem[];
  transactions: Transaction[];
}

export interface InsightItem {
  id: string;
  tone: 'positive' | 'warning' | 'neutral' | 'negative';
  title: string;
  detail: string;
}

export type CsvColumnKey = 'date' | 'description' | 'type' | 'category' | 'amount' | 'notes';

export type CsvColumnMapping = Record<CsvColumnKey, string>;

export interface ParsedCsvRow {
  rowIndex: number; // 1-based data row index
  raw: Record<string, string>;
  date: string | null;
  description: string;
  type: TransactionType | null;
  category: string;
  amountMinor: number | null;
  notes: string;
  importHash: string | null;
  errors: string[];
  isDuplicate: boolean;
  duplicateReason: string | null;
  selected: boolean;
}
