import type { Category, CurrencyCode, DateRangePreset } from '@/types/finance';

export const DEFAULT_CURRENCY: CurrencyCode = 'INR';

export const SYSTEM_CATEGORIES: Category[] = [
  // Income
  { id: 'cat-salary', user_id: null, name: 'Salary', slug: 'salary', type: 'income', color: '#10B981', icon: 'briefcase', is_system: true },
  { id: 'cat-freelance', user_id: null, name: 'Freelance', slug: 'freelance', type: 'income', color: '#34D399', icon: 'laptop', is_system: true },
  { id: 'cat-investments', user_id: null, name: 'Investments', slug: 'investments', type: 'income', color: '#06B6D4', icon: 'trending-up', is_system: true },
  { id: 'cat-bonus', user_id: null, name: 'Bonus', slug: 'bonus', type: 'income', color: '#22C55E', icon: 'sparkles', is_system: true },
  { id: 'cat-rental-income', user_id: null, name: 'Rental Income', slug: 'rental-income', type: 'income', color: '#14B8A6', icon: 'home', is_system: true },
  { id: 'cat-other-income', user_id: null, name: 'Other Income', slug: 'other-income', type: 'income', color: '#6EE7B7', icon: 'plus-circle', is_system: true },

  // Expense
  { id: 'cat-food', user_id: null, name: 'Food', slug: 'food', type: 'expense', color: '#10B981', icon: 'utensils', is_system: true },
  { id: 'cat-rent', user_id: null, name: 'Rent', slug: 'rent', type: 'expense', color: '#3B82F6', icon: 'home', is_system: true },
  { id: 'cat-transport', user_id: null, name: 'Transport', slug: 'transport', type: 'expense', color: '#06B6D4', icon: 'car', is_system: true },
  { id: 'cat-shopping', user_id: null, name: 'Shopping', slug: 'shopping', type: 'expense', color: '#8B5CF6', icon: 'shopping-bag', is_system: true },
  { id: 'cat-utilities', user_id: null, name: 'Utilities', slug: 'utilities', type: 'expense', color: '#F59E0B', icon: 'zap', is_system: true },
  { id: 'cat-entertainment', user_id: null, name: 'Entertainment', slug: 'entertainment', type: 'expense', color: '#EC4899', icon: 'film', is_system: true },
  { id: 'cat-healthcare', user_id: null, name: 'Healthcare', slug: 'healthcare', type: 'expense', color: '#EF4444', icon: 'heart-pulse', is_system: true },
  { id: 'cat-education', user_id: null, name: 'Education', slug: 'education', type: 'expense', color: '#6366F1', icon: 'graduation-cap', is_system: true },
  { id: 'cat-subscriptions', user_id: null, name: 'Subscriptions', slug: 'subscriptions', type: 'expense', color: '#14B8A6', icon: 'repeat', is_system: true },
  { id: 'cat-travel', user_id: null, name: 'Travel', slug: 'travel', type: 'expense', color: '#0EA5E9', icon: 'plane', is_system: true },
  { id: 'cat-other', user_id: null, name: 'Other', slug: 'other', type: 'expense', color: '#64748B', icon: 'tag', is_system: true },
];

export const INCOME_CATEGORY_NAMES = SYSTEM_CATEGORIES.filter((c) => c.type === 'income').map((c) => c.name);
export const EXPENSE_CATEGORY_NAMES = SYSTEM_CATEGORIES.filter((c) => c.type === 'expense').map((c) => c.name);

export const CATEGORY_COLOR_MAP: Record<string, string> = Object.fromEntries(
  SYSTEM_CATEGORIES.map((c) => [c.name.toLowerCase(), c.color])
);

export const FALLBACK_COLORS = [
  '#10B981',
  '#3B82F6',
  '#06B6D4',
  '#8B5CF6',
  '#F59E0B',
  '#EC4899',
  '#6366F1',
  '#14B8A6',
  '#EF4444',
  '#64748B',
];

export function getCategoryColor(category: string, customCategories?: Category[]): string {
  const lower = category.trim().toLowerCase();
  if (customCategories) {
    const match = customCategories.find((c) => c.name.toLowerCase() === lower);
    if (match) return match.color;
  }
  if (CATEGORY_COLOR_MAP[lower]) {
    return CATEGORY_COLOR_MAP[lower];
  }
  let hash = 0;
  for (let i = 0; i < lower.length; i++) {
    hash = (hash * 31 + lower.charCodeAt(i)) % FALLBACK_COLORS.length;
  }
  return FALLBACK_COLORS[Math.abs(hash)];
}

export const GOAL_COLORS = [
  '#10B981',
  '#3B82F6',
  '#8B5CF6',
  '#F59E0B',
  '#06B6D4',
  '#EC4899',
];

export const DATE_RANGE_OPTIONS: { value: DateRangePreset; label: string }[] = [
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'last_3_months', label: 'Last 3 Months' },
  { value: 'last_6_months', label: 'Last 6 Months' },
  { value: 'this_year', label: 'This Year' },
  { value: 'all_time', label: 'All Time' },
];

export const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: 'LayoutDashboard' },
  { href: '/transactions', label: 'Transactions', icon: 'ArrowLeftRight' },
  { href: '/budgets', label: 'Budgets', icon: 'Wallet' },
  { href: '/goals', label: 'Savings Goals', icon: 'Target' },
  { href: '/analytics', label: 'Analytics', icon: 'BarChart3' },
  { href: '/reports', label: 'Reports', icon: 'FileText' },
  { href: '/settings', label: 'Settings', icon: 'Settings' },
] as const;

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + deltaMonths, 1);
  return getCurrentMonthKey(d);
}

export function formatMonthLabel(monthKey: string, style: 'long' | 'short' = 'long'): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-IN', {
    month: style,
    year: 'numeric',
  });
}

export function formatDisplayDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatGreeting(name?: string | null): string {
  const hour = new Date().getHours();
  const salutation =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const cleanName = name?.trim().split(/\s+/)[0];
  return cleanName ? `${salutation}, ${cleanName}` : salutation;
}
