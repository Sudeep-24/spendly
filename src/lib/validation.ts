import { z } from 'zod';
import { parseAmountToMinor } from './currency';

const isoDateRegex = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const monthKeyRegex = /^\d{4}-(0[1-9]|1[0-2])$/;

export function isValidISODate(value: string): boolean {
  if (!isoDateRegex.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export const positiveAmountSchema = z
  .union([z.string(), z.number()])
  .transform((val) => parseAmountToMinor(val))
  .refine((minor): minor is number => minor !== null && minor > 0, {
    message: 'Enter a valid positive amount (up to 2 decimal places).',
  });

export const transactionFormSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, 'Description is required.')
    .max(200, 'Description must be 200 characters or fewer.'),
  amount: z
    .string()
    .trim()
    .min(1, 'Amount is required.')
    .refine((v) => {
      const m = parseAmountToMinor(v);
      return m !== null && m > 0;
    }, 'Enter a valid positive amount (max 2 decimal places).'),
  type: z.enum(['income', 'expense']),
  category: z
    .string()
    .trim()
    .min(1, 'Category is required.')
    .max(60, 'Category must be 60 characters or fewer.'),
  transaction_date: z
    .string()
    .trim()
    .refine(isValidISODate, 'Enter a valid date (YYYY-MM-DD).'),
  notes: z
    .string()
    .max(1000, 'Notes must be 1000 characters or fewer.')
    .optional()
    .default(''),
});

export const budgetFormSchema = z.object({
  category: z
    .string()
    .trim()
    .min(1, 'Category is required.')
    .max(60, 'Category must be 60 characters or fewer.'),
  month: z.string().regex(monthKeyRegex, 'Month must use YYYY-MM format.'),
  limit: z
    .string()
    .trim()
    .min(1, 'Budget limit is required.')
    .refine((v) => {
      const m = parseAmountToMinor(v);
      return m !== null && m > 0;
    }, 'Enter a valid positive limit (max 2 decimal places).'),
});

export const savingsGoalFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Goal name is required.')
    .max(120, 'Goal name must be 120 characters or fewer.'),
  category: z.string().trim().min(1).max(60).default('General'),
  target_amount: z
    .string()
    .trim()
    .min(1, 'Target amount is required.')
    .refine((v) => {
      const m = parseAmountToMinor(v);
      return m !== null && m > 0;
    }, 'Enter a valid positive target amount (max 2 decimal places).'),
  target_date: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((v) => v === '' || isValidISODate(v), 'Enter a valid target date.'),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#10B981'),
  notes: z.string().max(500).optional().default(''),
});

export const contributionFormSchema = z.object({
  amount: z
    .string()
    .trim()
    .min(1, 'Amount is required.')
    .refine((v) => {
      const m = parseAmountToMinor(v);
      return m !== null && m > 0;
    }, 'Enter a valid positive contribution amount.'),
  contribution_date: z
    .string()
    .trim()
    .refine(isValidISODate, 'Enter a valid date (YYYY-MM-DD).'),
  note: z.string().max(500).optional().default(''),
});

export const profileSettingsSchema = z.object({
  display_name: z
    .string()
    .trim()
    .min(1, 'Display name is required.')
    .max(100, 'Display name must be 100 characters or fewer.'),
  currency: z.enum(['INR', 'USD', 'EUR', 'GBP']),
  theme: z.enum(['light', 'dark', 'system']),
});

export const authSignInSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export const authSignUpSchema = authSignInSchema.extend({
  displayName: z
    .string()
    .trim()
    .min(2, 'Display name must be at least 2 characters.')
    .max(80, 'Display name is too long.'),
});
