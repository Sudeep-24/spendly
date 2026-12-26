import { createClient } from '@/lib/supabase/client';
import type {
  Budget,
  CurrencyCode,
  SavingsContribution,
  SavingsGoal,
  ThemeMode,
  Transaction,
  TransactionType,
  UserProfile,
} from '@/types/finance';

export interface CreateTransactionInput {
  description: string;
  amount_minor: number;
  type: TransactionType;
  category: string;
  transaction_date: string;
  notes?: string | null;
  import_hash?: string | null;
}

export interface UpsertBudgetInput {
  category: string;
  month: string;
  limit_minor: number;
}

export interface CreateGoalInput {
  name: string;
  category: string;
  target_amount_minor: number;
  target_date: string | null;
  color: string;
  notes?: string | null;
}

export interface CreateContributionInput {
  goal_id: string;
  amount_minor: number;
  contribution_date: string;
  note?: string | null;
}

export async function fetchUserWorkspace(userId: string): Promise<{
  profile: UserProfile | null;
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  contributions: SavingsContribution[];
  schemaMissing: boolean;
}> {
  const supabase = createClient();

  const [profileRes, txRes, budgetRes, goalsRes, contribRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('budgets')
      .select('*')
      .eq('user_id', userId)
      .order('month', { ascending: false }),
    supabase
      .from('savings_goals')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('savings_contributions')
      .select('*')
      .eq('user_id', userId)
      .order('contribution_date', { ascending: false }),
  ]);

  const errors = [profileRes.error, txRes.error, budgetRes.error, goalsRes.error, contribRes.error].filter(Boolean);
  const schemaMissing = errors.some(
    (e) => e?.code === '42P01' || e?.code === 'PGRST205' || /does not exist/i.test(e?.message ?? '')
  );

  if (schemaMissing) {
    return {
      profile: null,
      transactions: [],
      budgets: [],
      goals: [],
      contributions: [],
      schemaMissing: true,
    };
  }

  if (errors.length > 0) {
    throw new Error(errors[0]?.message || 'Failed to load financial data from Supabase.');
  }

  return {
    profile: (profileRes.data as UserProfile) ?? null,
    transactions: ((txRes.data ?? []) as Transaction[]).map((t) => ({
      ...t,
      amount_minor: Number(t.amount_minor),
    })),
    budgets: ((budgetRes.data ?? []) as Budget[]).map((b) => ({
      ...b,
      limit_minor: Number(b.limit_minor),
    })),
    goals: ((goalsRes.data ?? []) as SavingsGoal[]).map((g) => ({
      ...g,
      target_amount_minor: Number(g.target_amount_minor),
    })),
    contributions: ((contribRes.data ?? []) as SavingsContribution[]).map((c) => ({
      ...c,
      amount_minor: Number(c.amount_minor),
    })),
    schemaMissing: false,
  };
}

export async function dbInsertTransaction(
  userId: string,
  input: CreateTransactionInput
): Promise<Transaction> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('transactions')
    .insert({
      user_id: userId,
      description: input.description,
      amount_minor: input.amount_minor,
      type: input.type,
      category: input.category,
      transaction_date: input.transaction_date,
      notes: input.notes || null,
      import_hash: input.import_hash || null,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return { ...(data as Transaction), amount_minor: Number(data.amount_minor) };
}

export async function dbBulkInsertTransactions(
  userId: string,
  inputs: CreateTransactionInput[]
): Promise<Transaction[]> {
  if (inputs.length === 0) return [];
  const supabase = createClient();
  const payload = inputs.map((input) => ({
    user_id: userId,
    description: input.description,
    amount_minor: input.amount_minor,
    type: input.type,
    category: input.category,
    transaction_date: input.transaction_date,
    notes: input.notes || null,
    import_hash: input.import_hash || null,
  }));

  const { data, error } = await supabase.from('transactions').insert(payload).select('*');
  if (error) throw new Error(error.message);
  return ((data ?? []) as Transaction[]).map((t) => ({
    ...t,
    amount_minor: Number(t.amount_minor),
  }));
}

export async function dbUpdateTransaction(
  userId: string,
  id: string,
  input: CreateTransactionInput
): Promise<Transaction> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('transactions')
    .update({
      description: input.description,
      amount_minor: input.amount_minor,
      type: input.type,
      category: input.category,
      transaction_date: input.transaction_date,
      notes: input.notes || null,
      import_hash: input.import_hash || null,
    })
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return { ...(data as Transaction), amount_minor: Number(data.amount_minor) };
}

export async function dbDeleteTransaction(userId: string, id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw new Error(error.message);
}

export async function dbUpsertBudget(userId: string, input: UpsertBudgetInput): Promise<Budget> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('budgets')
    .upsert(
      {
        user_id: userId,
        category: input.category,
        month: input.month,
        limit_minor: input.limit_minor,
      },
      { onConflict: 'user_id,category,month' }
    )
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return { ...(data as Budget), limit_minor: Number(data.limit_minor) };
}

export async function dbDeleteBudget(userId: string, id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from('budgets')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw new Error(error.message);
}

export async function dbInsertGoal(userId: string, input: CreateGoalInput): Promise<SavingsGoal> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('savings_goals')
    .insert({
      user_id: userId,
      name: input.name,
      category: input.category,
      target_amount_minor: input.target_amount_minor,
      target_date: input.target_date || null,
      color: input.color,
      notes: input.notes || null,
      is_completed: false,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return { ...(data as SavingsGoal), target_amount_minor: Number(data.target_amount_minor) };
}

export async function dbUpdateGoal(
  userId: string,
  id: string,
  patch: Partial<CreateGoalInput & { is_completed: boolean }>
): Promise<SavingsGoal> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('savings_goals')
    .update(patch)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return { ...(data as SavingsGoal), target_amount_minor: Number(data.target_amount_minor) };
}

export async function dbDeleteGoal(userId: string, id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from('savings_goals')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw new Error(error.message);
}

export async function dbInsertContribution(
  userId: string,
  input: CreateContributionInput
): Promise<SavingsContribution> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('savings_contributions')
    .insert({
      user_id: userId,
      goal_id: input.goal_id,
      amount_minor: input.amount_minor,
      contribution_date: input.contribution_date,
      note: input.note || null,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return { ...(data as SavingsContribution), amount_minor: Number(data.amount_minor) };
}

export async function dbDeleteContribution(userId: string, id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from('savings_contributions')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw new Error(error.message);
}

export async function dbUpdateProfile(
  userId: string,
  email: string | null,
  patch: { display_name: string; currency: CurrencyCode; theme: ThemeMode }
): Promise<UserProfile> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('profiles')
    .upsert({ id: userId, email, ...patch })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as UserProfile;
}
