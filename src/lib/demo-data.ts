import { getCurrentMonthKey, shiftMonthKey } from './constants';
import { computeImportHash } from './csv';
import type {
  Budget,
  SavingsContribution,
  SavingsGoal,
  Transaction,
  UserProfile,
} from '@/types/finance';

export const DEMO_USER_ID = 'demo-user-spendly';

export const DEMO_PROFILE: UserProfile = {
  id: DEMO_USER_ID,
  email: 'demo@spendly.app',
  display_name: 'Aarav Sharma',
  currency: 'INR',
  theme: 'dark',
};

function makeDate(monthKey: string, day: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const maxDay = new Date(y, m, 0).getDate();
  const safeDay = Math.min(day, maxDay);
  return `${monthKey}-${String(safeDay).padStart(2, '0')}`;
}

function buildTx(
  id: string,
  monthKey: string,
  day: number,
  description: string,
  type: 'income' | 'expense',
  category: string,
  amountRupees: number,
  notes?: string
): Transaction {
  const date = makeDate(monthKey, day);
  const amount_minor = Math.round(amountRupees * 100);
  const now = new Date().toISOString();
  return {
    id,
    user_id: DEMO_USER_ID,
    description,
    amount_minor,
    type,
    category,
    transaction_date: date,
    notes: notes ?? null,
    import_hash: computeImportHash(date, description, type, amount_minor),
    created_at: `${date}T10:00:00.000Z`,
    updated_at: now,
  };
}

export interface DemoDataset {
  profile: UserProfile;
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  contributions: SavingsContribution[];
}

export function createDemoDataset(referenceDate = new Date()): DemoDataset {
  const currentMonth = getCurrentMonthKey(referenceDate);
  const months = [
    shiftMonthKey(currentMonth, -5),
    shiftMonthKey(currentMonth, -4),
    shiftMonthKey(currentMonth, -3),
    shiftMonthKey(currentMonth, -2),
    shiftMonthKey(currentMonth, -1),
    currentMonth,
  ];

  const tx: Transaction[] = [];
  let seq = 1;
  const add = (
    mKey: string,
    day: number,
    desc: string,
    type: 'income' | 'expense',
    cat: string,
    rupees: number,
    notes?: string
  ) => {
    tx.push(buildTx(`demo-tx-${seq++}`, mKey, day, desc, type, cat, rupees, notes));
  };

  // Seed 6 rich months of realistic Indian personal finance activity
  months.forEach((mKey, idx) => {
    const isCurrent = idx === 5;
    const isPrev = idx === 4;

    // Income
    add(mKey, 1, 'Monthly Salary — TechCorp India', 'income', 'Salary', idx >= 3 ? 92000 : 86000, 'Direct bank credit');
    if (idx % 2 === 1 || isCurrent) {
      add(mKey, 11, 'Frontend Freelance Retainer', 'income', 'Freelance', isCurrent ? 24500 : 18500 + idx * 1200, 'Design & Next.js consulting');
    }
    if (idx === 2 || isPrev) {
      add(mKey, 19, 'Index Fund Dividend', 'income', 'Investments', 4250, 'Quarterly payout');
    }
    if (idx === 3) {
      add(mKey, 15, 'Performance Bonus', 'income', 'Bonus', 28000, 'Q3 milestone bonus');
    }

    // Core monthly expenses
    add(mKey, 2, 'Apartment Rent — Indiranagar', 'expense', 'Rent', 24000, '2BHK flat rent');
    add(mKey, 4, 'BigBasket Monthly Groceries', 'expense', 'Food', 5400 + (idx % 3) * 650, 'Staples & fresh produce');
    add(mKey, 5, 'BESCOM Electricity & Wi-Fi', 'expense', 'Utilities', 2850 + (idx % 2) * 420, 'Power + ACT Fibernet');
    add(mKey, 7, 'Metro Card & Uber Commute', 'expense', 'Transport', 2450 + (idx % 4) * 320, 'Work commute');
    add(mKey, 9, 'Swiggy & Cafe Orders', 'expense', 'Food', isCurrent ? 3920.5 : 3180 + (idx % 3) * 410, 'Weekday lunches & coffee');
    add(mKey, 12, 'Streaming & Cloud Apps', 'expense', 'Subscriptions', 1498, 'Spotify, Netflix, iCloud');
    add(mKey, 14, 'Myntra Apparel Order', 'expense', 'Shopping', isCurrent ? 4899 : 2650 + (idx % 2) * 1400, 'Wardrobe essentials');
    add(mKey, 16, 'PVR Cinema & Weekend Dinner', 'expense', 'Entertainment', 2250 + (idx % 3) * 550, 'Friends outing');
    add(mKey, 18, 'Pharmacy & Health Checkup', 'expense', 'Healthcare', idx === 1 ? 4800 : 980, 'Routine wellness');
    add(mKey, 21, 'System Design Course Books', 'expense', 'Education', isCurrent ? 1899 : idx === 2 ? 3200 : 1200, 'Engineering prep');

    if (idx === 1 || idx === 4) {
      add(mKey, 23, 'Coorg Weekend Getaway', 'expense', 'Travel', idx === 4 ? 7850 : 6200, 'Fuel & homestay split');
    }
    if (isCurrent) {
      add(mKey, 20, 'Electronics Accessories', 'expense', 'Shopping', 3499, 'USB-C hub & mouse');
      add(mKey, 22, 'Local Produce & Bakery', 'expense', 'Food', 1640.75, 'Weekend market');
      add(mKey, 24, 'Cab to Airport', 'expense', 'Transport', 1180, 'Morning pickup');
    }
  });

  // Sort newest first
  tx.sort((a, b) => b.transaction_date.localeCompare(a.transaction_date));

  const now = new Date().toISOString();

  // Monthly budgets for current and previous month
  const budgets: Budget[] = [
    { id: 'demo-b-1', user_id: DEMO_USER_ID, category: 'Food', month: currentMonth, limit_minor: 1200000, created_at: now, updated_at: now },
    { id: 'demo-b-2', user_id: DEMO_USER_ID, category: 'Shopping', month: currentMonth, limit_minor: 800000, created_at: now, updated_at: now }, // Over budget! (₹8,398 / ₹8,000)
    { id: 'demo-b-3', user_id: DEMO_USER_ID, category: 'Rent', month: currentMonth, limit_minor: 2400000, created_at: now, updated_at: now }, // 100% approaching
    { id: 'demo-b-4', user_id: DEMO_USER_ID, category: 'Transport', month: currentMonth, limit_minor: 500000, created_at: now, updated_at: now },
    { id: 'demo-b-5', user_id: DEMO_USER_ID, category: 'Utilities', month: currentMonth, limit_minor: 450000, created_at: now, updated_at: now },
    { id: 'demo-b-6', user_id: DEMO_USER_ID, category: 'Entertainment', month: currentMonth, limit_minor: 400000, created_at: now, updated_at: now },
    { id: 'demo-b-7', user_id: DEMO_USER_ID, category: 'Education', month: currentMonth, limit_minor: 350000, created_at: now, updated_at: now },
    // Previous month budgets
    { id: 'demo-b-p1', user_id: DEMO_USER_ID, category: 'Food', month: months[4], limit_minor: 1200000, created_at: now, updated_at: now },
    { id: 'demo-b-p2', user_id: DEMO_USER_ID, category: 'Shopping', month: months[4], limit_minor: 750000, created_at: now, updated_at: now },
    { id: 'demo-b-p3', user_id: DEMO_USER_ID, category: 'Travel', month: months[4], limit_minor: 1000000, created_at: now, updated_at: now },
  ];

  // Savings goals
  const goals: SavingsGoal[] = [
    {
      id: 'demo-g-1',
      user_id: DEMO_USER_ID,
      name: 'Emergency Fund',
      category: 'Safety Net',
      target_amount_minor: 30000000, // ₹3,00,000
      target_date: makeDate(shiftMonthKey(currentMonth, 6), 30),
      color: '#10B981',
      is_completed: false,
      notes: '6 months of essential living expenses',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'demo-g-2',
      user_id: DEMO_USER_ID,
      name: 'MacBook Pro Upgrade',
      category: 'Laptop',
      target_amount_minor: 18500000, // ₹1,85,000
      target_date: makeDate(shiftMonthKey(currentMonth, 3), 15),
      color: '#3B82F6',
      is_completed: false,
      notes: 'Workstation upgrade for software dev',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'demo-g-3',
      user_id: DEMO_USER_ID,
      name: 'Goa & Kerala Trip',
      category: 'Vacation',
      target_amount_minor: 6500000, // ₹65,000
      target_date: makeDate(shiftMonthKey(currentMonth, 4), 10),
      color: '#8B5CF6',
      is_completed: false,
      notes: 'Annual holiday fund',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'demo-g-4',
      user_id: DEMO_USER_ID,
      name: 'AWS Certification',
      category: 'Education',
      target_amount_minor: 2500000, // ₹25,000
      target_date: makeDate(months[4], 28),
      color: '#F59E0B',
      is_completed: true,
      notes: 'Exam voucher + practice labs completed',
      created_at: now,
      updated_at: now,
    },
  ];

  // Separate savings contributions (never mixed into income/expense totals)
  const contributions: SavingsContribution[] = [
    { id: 'demo-c-1', user_id: DEMO_USER_ID, goal_id: 'demo-g-1', amount_minor: 7500000, contribution_date: makeDate(months[0], 5), note: 'Initial emergency seed', created_at: now },
    { id: 'demo-c-2', user_id: DEMO_USER_ID, goal_id: 'demo-g-1', amount_minor: 3500000, contribution_date: makeDate(months[2], 5), note: 'Monthly transfer', created_at: now },
    { id: 'demo-c-3', user_id: DEMO_USER_ID, goal_id: 'demo-g-1', amount_minor: 4500000, contribution_date: makeDate(months[4], 4), note: 'Bonus allocation', created_at: now },
    { id: 'demo-c-4', user_id: DEMO_USER_ID, goal_id: 'demo-g-1', amount_minor: 3000000, contribution_date: makeDate(currentMonth, 5), note: 'December auto-save', created_at: now },

    { id: 'demo-c-5', user_id: DEMO_USER_ID, goal_id: 'demo-g-2', amount_minor: 4000000, contribution_date: makeDate(months[2], 12), note: 'Freelance earnings', created_at: now },
    { id: 'demo-c-6', user_id: DEMO_USER_ID, goal_id: 'demo-g-2', amount_minor: 3200000, contribution_date: makeDate(months[3], 18), note: 'Q3 bonus share', created_at: now },
    { id: 'demo-c-7', user_id: DEMO_USER_ID, goal_id: 'demo-g-2', amount_minor: 2800000, contribution_date: makeDate(currentMonth, 12), note: 'December allocation', created_at: now },

    { id: 'demo-c-8', user_id: DEMO_USER_ID, goal_id: 'demo-g-3', amount_minor: 1800000, contribution_date: makeDate(months[3], 22), note: 'Trip kickoff', created_at: now },
    { id: 'demo-c-9', user_id: DEMO_USER_ID, goal_id: 'demo-g-3', amount_minor: 1450000, contribution_date: makeDate(months[5], 8), note: 'Top-up savings', created_at: now },

    { id: 'demo-c-10', user_id: DEMO_USER_ID, goal_id: 'demo-g-4', amount_minor: 2500000, contribution_date: makeDate(months[4], 10), note: 'Fully funded', created_at: now },
  ];

  return {
    profile: DEMO_PROFILE,
    transactions: tx,
    budgets,
    goals,
    contributions,
  };
}
