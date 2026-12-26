'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { toast } from 'sonner';
import { createDemoDataset, DEMO_USER_ID, type DemoDataset } from '@/lib/demo-data';
import { computeImportHash } from '@/lib/csv';
import {
  dbBulkInsertTransactions,
  dbDeleteBudget,
  dbDeleteContribution,
  dbDeleteGoal,
  dbDeleteTransaction,
  dbInsertContribution,
  dbInsertGoal,
  dbInsertTransaction,
  dbUpdateGoal,
  dbUpdateProfile,
  dbUpdateTransaction,
  dbUpsertBudget,
  fetchUserWorkspace,
  type CreateContributionInput,
  type CreateGoalInput,
  type CreateTransactionInput,
  type UpsertBudgetInput,
} from '@/lib/finance-service';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { useTheme } from './theme-provider';
import type {
  Budget,
  CurrencyCode,
  DateRangePreset,
  SavingsContribution,
  SavingsGoal,
  ThemeMode,
  Transaction,
  UserProfile,
} from '@/types/finance';

export type WorkspaceMode = 'loading' | 'demo' | 'auth' | 'guest';

const DEMO_STORAGE_KEY = 'spendly_demo_workspace_v1';

interface FinanceContextValue {
  mode: WorkspaceMode;
  isDemo: boolean;
  isLoading: boolean;
  supabaseReady: boolean;
  schemaMissing: boolean;
  userId: string | null;
  userEmail: string | null;
  profile: UserProfile;
  currency: CurrencyCode;
  dateRange: DateRangePreset;
  setDateRange: (range: DateRangePreset) => void;
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  contributions: SavingsContribution[];
  error: string | null;
  refreshData: () => Promise<void>;
  enterDemoMode: () => void;
  resetDemoData: () => void;
  exitDemoMode: () => void;
  signOut: () => Promise<void>;
  addTransaction: (input: CreateTransactionInput) => Promise<void>;
  importTransactions: (inputs: CreateTransactionInput[]) => Promise<number>;
  updateTransaction: (id: string, input: CreateTransactionInput) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  upsertBudget: (input: UpsertBudgetInput) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  addGoal: (input: CreateGoalInput) => Promise<void>;
  updateGoal: (id: string, patch: Partial<CreateGoalInput & { is_completed: boolean }>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  addContribution: (input: CreateContributionInput) => Promise<void>;
  deleteContribution: (id: string) => Promise<void>;
  updateProfile: (patch: { display_name: string; currency: CurrencyCode; theme: ThemeMode }) => Promise<void>;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadOrSeedDemo(): DemoDataset {
  if (typeof window === 'undefined') {
    return createDemoDataset();
  }
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoDataset;
      if (parsed && Array.isArray(parsed.transactions) && Array.isArray(parsed.budgets) && Array.isArray(parsed.goals)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupt demo state
  }
  const fresh = createDemoDataset();
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // ignore storage quota errors
  }
  return fresh;
}

function persistDemo(data: DemoDataset) {
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const { setTheme } = useTheme();
  const supabaseReady = useMemo(() => isSupabaseConfigured(), []);

  const [mode, setMode] = useState<WorkspaceMode>('loading');
  const [schemaMissing, setSchemaMissing] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile>({
    id: DEMO_USER_ID,
    email: null,
    display_name: 'Spendly User',
    currency: 'INR',
    theme: 'dark',
  });
  const [dateRange, setDateRange] = useState<DateRangePreset>('this_month');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [contributions, setContributions] = useState<SavingsContribution[]>([]);
  const [error, setError] = useState<string | null>(null);

  const hydratedRef = useRef(false);

  const activateDemoState = useCallback(() => {
    const demo = loadOrSeedDemo();
    setMode('demo');
    setSchemaMissing(false);
    setUserId(DEMO_USER_ID);
    setUserEmail(demo.profile.email);
    setProfile(demo.profile);
    setTransactions(demo.transactions);
    setBudgets(demo.budgets);
    setGoals(demo.goals);
    setContributions(demo.contributions);
    setError(null);
  }, []);

  const loadAuthenticatedWorkspace = useCallback(
    async (uid: string, email: string | null, displayNameFallback?: string | null) => {
      setMode('loading');
      setError(null);
      try {
        const result = await fetchUserWorkspace(uid);
        setUserId(uid);
        setUserEmail(email);
        setSchemaMissing(result.schemaMissing);

        const fallbackName =
          displayNameFallback?.trim() ||
          email?.split('@')[0] ||
          'Spendly User';

        const loadedProfile: UserProfile = result.profile ?? {
          id: uid,
          email,
          display_name: fallbackName,
          currency: 'INR',
          theme: 'dark',
        };

        setProfile(loadedProfile);
        setTransactions(result.transactions);
        setBudgets(result.budgets);
        setGoals(result.goals);
        setContributions(result.contributions);
        setMode('auth');

        if (loadedProfile.theme) {
          setTheme(loadedProfile.theme);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to load workspace.';
        setError(message);
        setMode('auth');
      }
    },
    [setTheme]
  );

  // Sync demo data to localStorage on mutations
  useEffect(() => {
    if (mode !== 'demo') return;
    persistDemo({ profile, transactions, budgets, goals, contributions });
  }, [mode, profile, transactions, budgets, goals, contributions]);

  // Initial session hydration
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;

    if (!supabaseReady) {
      activateDemoState();
      return;
    }

    const supabase = createClient();

    supabase.auth
      .getSession()
      .then(({ data }) => {
        const sessionUser = data.session?.user;
        if (sessionUser) {
          const metaName =
            typeof sessionUser.user_metadata?.display_name === 'string'
              ? sessionUser.user_metadata.display_name
              : null;
          loadAuthenticatedWorkspace(sessionUser.id, sessionUser.email ?? null, metaName);
        } else {
          // Default to isolated Demo Mode so reviewers immediately see a rich product
          activateDemoState();
        }
      })
      .catch(() => {
        activateDemoState();
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        const metaName =
          typeof session.user.user_metadata?.display_name === 'string'
            ? session.user.user_metadata.display_name
            : null;
        loadAuthenticatedWorkspace(session.user.id, session.user.email ?? null, metaName);
      } else if (event === 'SIGNED_OUT') {
        activateDemoState();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabaseReady, activateDemoState, loadAuthenticatedWorkspace]);

  const refreshData = useCallback(async () => {
    if (mode === 'demo') {
      activateDemoState();
      return;
    }
    if (mode === 'auth' && userId) {
      await loadAuthenticatedWorkspace(userId, userEmail, profile.display_name);
    }
  }, [mode, userId, userEmail, profile.display_name, activateDemoState, loadAuthenticatedWorkspace]);

  const enterDemoMode = useCallback(() => {
    activateDemoState();
    toast.success('Exploring Spendly Demo Mode');
  }, [activateDemoState]);

  const resetDemoData = useCallback(() => {
    const fresh = createDemoDataset();
    persistDemo(fresh);
    setProfile(fresh.profile);
    setTransactions(fresh.transactions);
    setBudgets(fresh.budgets);
    setGoals(fresh.goals);
    setContributions(fresh.contributions);
    toast.success('Demo data reset to defaults');
  }, []);

  const exitDemoMode = useCallback(() => {
    activateDemoState();
  }, [activateDemoState]);

  const signOut = useCallback(async () => {
    if (mode === 'auth' && supabaseReady) {
      const supabase = createClient();
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        toast.error(signOutError.message);
        return;
      }
      toast.success('Signed out safely');
    }
    activateDemoState();
  }, [mode, supabaseReady, activateDemoState]);

  // --- Transactions CRUD ---
  const addTransaction = useCallback(
    async (input: CreateTransactionInput) => {
      const hash =
        input.import_hash ??
        computeImportHash(input.transaction_date, input.description, input.type, input.amount_minor);

      if (mode === 'demo') {
        const now = new Date().toISOString();
        const created: Transaction = {
          id: makeId('demo-tx'),
          user_id: DEMO_USER_ID,
          description: input.description.trim(),
          amount_minor: input.amount_minor,
          type: input.type,
          category: input.category.trim(),
          transaction_date: input.transaction_date,
          notes: input.notes?.trim() || null,
          import_hash: hash,
          created_at: now,
          updated_at: now,
        };
        setTransactions((prev) =>
          [created, ...prev].sort((a, b) => b.transaction_date.localeCompare(a.transaction_date))
        );
        toast.success(`${input.type === 'income' ? 'Income' : 'Expense'} added`);
        return;
      }

      if (!userId) throw new Error('Please sign in to save transactions.');
      const created = await dbInsertTransaction(userId, { ...input, import_hash: hash });
      setTransactions((prev) =>
        [created, ...prev].sort((a, b) => b.transaction_date.localeCompare(a.transaction_date))
      );
      toast.success(`${input.type === 'income' ? 'Income' : 'Expense'} saved`);
    },
    [mode, userId]
  );

  const importTransactions = useCallback(
    async (inputs: CreateTransactionInput[]): Promise<number> => {
      if (inputs.length === 0) return 0;

      if (mode === 'demo') {
        const now = new Date().toISOString();
        const created: Transaction[] = inputs.map((input) => ({
          id: makeId('demo-imp'),
          user_id: DEMO_USER_ID,
          description: input.description.trim(),
          amount_minor: input.amount_minor,
          type: input.type,
          category: input.category.trim(),
          transaction_date: input.transaction_date,
          notes: input.notes?.trim() || null,
          import_hash:
            input.import_hash ??
            computeImportHash(input.transaction_date, input.description, input.type, input.amount_minor),
          created_at: now,
          updated_at: now,
        }));
        setTransactions((prev) =>
          [...created, ...prev].sort((a, b) => b.transaction_date.localeCompare(a.transaction_date))
        );
        toast.success(`Imported ${created.length} transaction${created.length === 1 ? '' : 's'}`);
        return created.length;
      }

      if (!userId) throw new Error('Please sign in to import transactions.');
      const inserted = await dbBulkInsertTransactions(userId, inputs);
      setTransactions((prev) =>
        [...inserted, ...prev].sort((a, b) => b.transaction_date.localeCompare(a.transaction_date))
      );
      toast.success(`Imported ${inserted.length} transaction${inserted.length === 1 ? '' : 's'}`);
      return inserted.length;
    },
    [mode, userId]
  );

  const updateTransaction = useCallback(
    async (id: string, input: CreateTransactionInput) => {
      const hash =
        input.import_hash ??
        computeImportHash(input.transaction_date, input.description, input.type, input.amount_minor);

      if (mode === 'demo') {
        setTransactions((prev) =>
          prev
            .map((t) =>
              t.id === id
                ? {
                    ...t,
                    description: input.description.trim(),
                    amount_minor: input.amount_minor,
                    type: input.type,
                    category: input.category.trim(),
                    transaction_date: input.transaction_date,
                    notes: input.notes?.trim() || null,
                    import_hash: hash,
                    updated_at: new Date().toISOString(),
                  }
                : t
            )
            .sort((a, b) => b.transaction_date.localeCompare(a.transaction_date))
        );
        toast.success('Transaction updated');
        return;
      }

      if (!userId) throw new Error('Please sign in to update transactions.');
      const updated = await dbUpdateTransaction(userId, id, { ...input, import_hash: hash });
      setTransactions((prev) =>
        prev
          .map((t) => (t.id === id ? updated : t))
          .sort((a, b) => b.transaction_date.localeCompare(a.transaction_date))
      );
      toast.success('Transaction updated');
    },
    [mode, userId]
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      if (mode === 'demo') {
        setTransactions((prev) => prev.filter((t) => t.id !== id));
        toast.success('Transaction deleted');
        return;
      }

      if (!userId) throw new Error('Please sign in to delete transactions.');
      await dbDeleteTransaction(userId, id);
      setTransactions((prev) => prev.filter((t) => t.id !== id));
      toast.success('Transaction deleted');
    },
    [mode, userId]
  );

  // --- Budgets CRUD ---
  const upsertBudget = useCallback(
    async (input: UpsertBudgetInput) => {
      if (mode === 'demo') {
        const now = new Date().toISOString();
        setBudgets((prev) => {
          const existingIdx = prev.findIndex(
            (b) =>
              b.month === input.month &&
              b.category.toLowerCase() === input.category.trim().toLowerCase()
          );
          if (existingIdx >= 0) {
            const copy = [...prev];
            copy[existingIdx] = {
              ...copy[existingIdx],
              limit_minor: input.limit_minor,
              updated_at: now,
            };
            return copy;
          }
          return [
            {
              id: makeId('demo-b'),
              user_id: DEMO_USER_ID,
              category: input.category.trim(),
              month: input.month,
              limit_minor: input.limit_minor,
              created_at: now,
              updated_at: now,
            },
            ...prev,
          ];
        });
        toast.success('Budget saved');
        return;
      }

      if (!userId) throw new Error('Please sign in to save budgets.');
      const saved = await dbUpsertBudget(userId, input);
      setBudgets((prev) => {
        const idx = prev.findIndex((b) => b.id === saved.id || (b.month === saved.month && b.category.toLowerCase() === saved.category.toLowerCase()));
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = saved;
          return copy;
        }
        return [saved, ...prev];
      });
      toast.success('Budget saved');
    },
    [mode, userId]
  );

  const deleteBudget = useCallback(
    async (id: string) => {
      if (mode === 'demo') {
        setBudgets((prev) => prev.filter((b) => b.id !== id));
        toast.success('Budget removed');
        return;
      }

      if (!userId) throw new Error('Please sign in to remove budgets.');
      await dbDeleteBudget(userId, id);
      setBudgets((prev) => prev.filter((b) => b.id !== id));
      toast.success('Budget removed');
    },
    [mode, userId]
  );

  // --- Savings Goals CRUD ---
  const addGoal = useCallback(
    async (input: CreateGoalInput) => {
      if (mode === 'demo') {
        const now = new Date().toISOString();
        const created: SavingsGoal = {
          id: makeId('demo-g'),
          user_id: DEMO_USER_ID,
          name: input.name.trim(),
          category: input.category.trim() || 'General',
          target_amount_minor: input.target_amount_minor,
          target_date: input.target_date || null,
          color: input.color,
          is_completed: false,
          notes: input.notes?.trim() || null,
          created_at: now,
          updated_at: now,
        };
        setGoals((prev) => [created, ...prev]);
        toast.success('Savings goal created');
        return;
      }

      if (!userId) throw new Error('Please sign in to create savings goals.');
      const created = await dbInsertGoal(userId, input);
      setGoals((prev) => [created, ...prev]);
      toast.success('Savings goal created');
    },
    [mode, userId]
  );

  const updateGoal = useCallback(
    async (id: string, patch: Partial<CreateGoalInput & { is_completed: boolean }>) => {
      if (mode === 'demo') {
        setGoals((prev) =>
          prev.map((g) =>
            g.id === id ? { ...g, ...patch, updated_at: new Date().toISOString() } : g
          )
        );
        toast.success('Goal updated');
        return;
      }

      if (!userId) throw new Error('Please sign in to update goals.');
      const updated = await dbUpdateGoal(userId, id, patch);
      setGoals((prev) => prev.map((g) => (g.id === id ? updated : g)));
      toast.success('Goal updated');
    },
    [mode, userId]
  );

  const deleteGoal = useCallback(
    async (id: string) => {
      if (mode === 'demo') {
        setGoals((prev) => prev.filter((g) => g.id !== id));
        setContributions((prev) => prev.filter((c) => c.goal_id !== id));
        toast.success('Goal deleted');
        return;
      }

      if (!userId) throw new Error('Please sign in to delete goals.');
      await dbDeleteGoal(userId, id);
      setGoals((prev) => prev.filter((g) => g.id !== id));
      setContributions((prev) => prev.filter((c) => c.goal_id !== id));
      toast.success('Goal deleted');
    },
    [mode, userId]
  );

  const addContribution = useCallback(
    async (input: CreateContributionInput) => {
      if (mode === 'demo') {
        const created: SavingsContribution = {
          id: makeId('demo-c'),
          user_id: DEMO_USER_ID,
          goal_id: input.goal_id,
          amount_minor: input.amount_minor,
          contribution_date: input.contribution_date,
          note: input.note?.trim() || null,
          created_at: new Date().toISOString(),
        };
        setContributions((prev) =>
          [created, ...prev].sort((a, b) => b.contribution_date.localeCompare(a.contribution_date))
        );
        toast.success('Contribution recorded');
        return;
      }

      if (!userId) throw new Error('Please sign in to record contributions.');
      const created = await dbInsertContribution(userId, input);
      setContributions((prev) =>
        [created, ...prev].sort((a, b) => b.contribution_date.localeCompare(a.contribution_date))
      );
      toast.success('Contribution recorded');
    },
    [mode, userId]
  );

  const deleteContribution = useCallback(
    async (id: string) => {
      if (mode === 'demo') {
        setContributions((prev) => prev.filter((c) => c.id !== id));
        toast.success('Contribution removed');
        return;
      }

      if (!userId) throw new Error('Please sign in to delete contributions.');
      await dbDeleteContribution(userId, id);
      setContributions((prev) => prev.filter((c) => c.id !== id));
      toast.success('Contribution removed');
    },
    [mode, userId]
  );

  // --- Profile Settings ---
  const updateProfile = useCallback(
    async (patch: { display_name: string; currency: CurrencyCode; theme: ThemeMode }) => {
      setTheme(patch.theme);
      if (mode === 'demo') {
        setProfile((prev) => ({
          ...prev,
          display_name: patch.display_name,
          currency: patch.currency,
          theme: patch.theme,
          updated_at: new Date().toISOString(),
        }));
        toast.success('Preferences saved');
        return;
      }

      if (!userId) throw new Error('Please sign in to update profile.');
      const updated = await dbUpdateProfile(userId, userEmail, patch);
      setProfile(updated);
      toast.success('Profile & preferences saved');
    },
    [mode, userId, userEmail, setTheme]
  );

  const value: FinanceContextValue = {
    mode,
    isDemo: mode === 'demo',
    isLoading: mode === 'loading',
    supabaseReady,
    schemaMissing,
    userId,
    userEmail,
    profile,
    currency: profile.currency ?? 'INR',
    dateRange,
    setDateRange,
    transactions,
    budgets,
    goals,
    contributions,
    error,
    refreshData,
    enterDemoMode,
    resetDemoData,
    exitDemoMode,
    signOut,
    addTransaction,
    importTransactions,
    updateTransaction,
    deleteTransaction,
    upsertBudget,
    deleteBudget,
    addGoal,
    updateGoal,
    deleteGoal,
    addContribution,
    deleteContribution,
    updateProfile,
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance must be used within FinanceProvider');
  }
  return ctx;
}
