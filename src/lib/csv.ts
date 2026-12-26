import Papa from 'papaparse';
import { minorToInputString, parseAmountToMinor } from './currency';
import { isValidISODate } from './validation';
import type {
  CsvColumnKey,
  CsvColumnMapping,
  ParsedCsvRow,
  Transaction,
  TransactionType,
} from '@/types/finance';

export const SAMPLE_CSV_CONTENT = `date,description,type,category,amount,notes
2026-12-01,Monthly Salary,income,Salary,85000.00,December payroll
2026-12-03,Apartment Rent,expense,Rent,22000.00,Monthly flat rent
2026-12-05,Fresh Supermarket,expense,Food,3450.50,Weekly groceries
2026-12-07,Metro & Cab Pass,expense,Transport,1200.00,Office commute
2026-12-10,UI Design Freelance,income,Freelance,18500.00,Milestone payment
2026-12-12,Cloud & Internet Bill,expense,Utilities,1499.00,Fiber broadband
`;

const HEADER_ALIASES: Record<CsvColumnKey, string[]> = {
  date: ['date', 'transaction date', 'txn date', 'posted date', 'value date', 'day'],
  description: ['description', 'desc', 'merchant', 'narration', 'title', 'name', 'particulars', 'details', 'memo'],
  type: ['type', 'transaction type', 'txn type', 'dr/cr', 'debit/credit', 'direction', 'kind'],
  category: ['category', 'cat', 'group', 'label', 'tag'],
  amount: ['amount', 'value', 'sum', 'price', 'total', 'amt'],
  notes: ['notes', 'note', 'remarks', 'comment', 'comments'],
};

const MONTH_ABBR: Record<string, number> = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Parses common date formats into ISO YYYY-MM-DD:
 * - YYYY-MM-DD / YYYY/MM/DD
 * - DD/MM/YYYY or DD-MM-YYYY (Indian/European convention when first part <= 31 and second <= 12)
 * - MM/DD/YYYY (detected when second part > 12)
 * - DD MMM YYYY (e.g., "05 Dec 2026")
 */
export function parseFlexibleDate(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;

  // ISO format YYYY-MM-DD or YYYY/MM/DD (optionally with trailing time)
  const isoMatch = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const candidate = `${y}-${pad2(Number(m))}-${pad2(Number(d))}`;
    return isValidISODate(candidate) ? candidate : null;
  }

  // DD/MM/YYYY or MM/DD/YYYY or DD-MM-YYYY
  const slashMatch = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (slashMatch) {
    const a = Number(slashMatch[1]);
    const b = Number(slashMatch[2]);
    const y = Number(slashMatch[3]);
    let day = a;
    let month = b;
    // If second number > 12, clearly MM/DD/YYYY
    if (b > 12 && a <= 12) {
      month = a;
      day = b;
    }
    const candidate = `${y}-${pad2(month)}-${pad2(day)}`;
    return isValidISODate(candidate) ? candidate : null;
  }

  // DD MMM YYYY (e.g., "5 Dec 2026" or "05-Dec-2026")
  const textMatch = s.match(/^(\d{1,2})[\s-]+([A-Za-z]+)[\s,-]+(\d{4})$/);
  if (textMatch) {
    const day = Number(textMatch[1]);
    const month = MONTH_ABBR[textMatch[2].toLowerCase()];
    const y = Number(textMatch[3]);
    if (month) {
      const candidate = `${y}-${pad2(month)}-${pad2(day)}`;
      return isValidISODate(candidate) ? candidate : null;
    }
  }

  // MMM DD, YYYY (e.g., "Dec 5, 2026")
  const usTextMatch = s.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  if (usTextMatch) {
    const month = MONTH_ABBR[usTextMatch[1].toLowerCase()];
    const day = Number(usTextMatch[2]);
    const y = Number(usTextMatch[3]);
    if (month) {
      const candidate = `${y}-${pad2(month)}-${pad2(day)}`;
      return isValidISODate(candidate) ? candidate : null;
    }
  }

  return null;
}

export function normalizeTransactionType(
  rawType: string | undefined,
  rawAmount: string
): TransactionType | null {
  const t = (rawType ?? '').trim().toLowerCase();
  if (['income', 'credit', 'cr', 'in', 'deposit', 'earning', 'salary'].includes(t)) {
    return 'income';
  }
  if (['expense', 'debit', 'dr', 'out', 'withdrawal', 'spend', 'spending', 'payment'].includes(t)) {
    return 'expense';
  }
  if (!t) {
    const trimmedAmount = rawAmount.trim();
    if (trimmedAmount.startsWith('-') || (trimmedAmount.startsWith('(') && trimmedAmount.endsWith(')'))) {
      return 'expense';
    }
    if (trimmedAmount.startsWith('+')) {
      return 'income';
    }
  }
  return null;
}

/**
 * Computes a deterministic hash string for duplicate transaction detection.
 */
export function computeImportHash(
  date: string,
  description: string,
  type: TransactionType,
  amountMinor: number
): string {
  const key = `${date}|${description.trim().toLowerCase().replace(/\s+/g, ' ')}|${type}|${amountMinor}`;
  // Simple FNV-1a 32-bit hash encoded base36 (deterministic, sync, browser & node safe)
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `tx_${(hash >>> 0).toString(36)}_${amountMinor}`;
}

export function autoDetectColumnMapping(headers: string[]): CsvColumnMapping {
  const lowerMap = headers.map((h) => ({ raw: h, norm: h.trim().toLowerCase() }));
  const find = (key: CsvColumnKey): string => {
    const aliases = HEADER_ALIASES[key];
    // Exact match first
    for (const alias of aliases) {
      const exact = lowerMap.find((h) => h.norm === alias);
      if (exact) return exact.raw;
    }
    // Partial contains match
    for (const alias of aliases) {
      const partial = lowerMap.find((h) => h.norm.includes(alias));
      if (partial) return partial.raw;
    }
    return '';
  };

  return {
    date: find('date'),
    description: find('description'),
    type: find('type'),
    category: find('category'),
    amount: find('amount'),
    notes: find('notes'),
  };
}

export function parseCsvText(csvText: string): {
  headers: string[];
  rows: Record<string, string>[];
  parseErrors: string[];
} {
  const result = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim(),
  });

  const headers = (result.meta.fields ?? []).filter((f) => f.trim().length > 0);
  const parseErrors = result.errors
    .filter((e) => e.code !== 'TooFewFields' || e.message)
    .map((e) => (e.row !== undefined ? `Row ${e.row + 2}: ${e.message}` : e.message));

  return {
    headers,
    rows: result.data ?? [],
    parseErrors,
  };
}

/**
 * Validates and transforms raw CSV rows according to column mapping, flagging invalid rows and duplicates.
 */
export function validateCsvRows(
  rows: Record<string, string>[],
  mapping: CsvColumnMapping,
  existingTransactions: Pick<Transaction, 'transaction_date' | 'description' | 'type' | 'amount_minor' | 'import_hash'>[]
): ParsedCsvRow[] {
  const existingHashes = new Set<string>();
  for (const t of existingTransactions) {
    existingHashes.add(
      t.import_hash || computeImportHash(t.transaction_date, t.description, t.type, t.amount_minor)
    );
  }

  const seenInFile = new Set<string>();

  return rows.map((raw, idx) => {
    const errors: string[] = [];

    const rawDate = mapping.date ? (raw[mapping.date] ?? '') : '';
    const rawDesc = mapping.description ? (raw[mapping.description] ?? '').trim() : '';
    const rawType = mapping.type ? (raw[mapping.type] ?? '') : '';
    const rawCat = mapping.category ? (raw[mapping.category] ?? '').trim() : '';
    const rawAmount = mapping.amount ? (raw[mapping.amount] ?? '') : '';
    const rawNotes = mapping.notes ? (raw[mapping.notes] ?? '').trim() : '';

    const parsedDate = parseFlexibleDate(rawDate);
    if (!parsedDate) {
      errors.push(rawDate ? `Invalid date "${rawDate}"` : 'Missing date');
    }

    if (!rawDesc) {
      errors.push('Missing description');
    } else if (rawDesc.length > 200) {
      errors.push('Description exceeds 200 characters');
    }

    const signedMinor = parseAmountToMinor(rawAmount, { allowNegative: true });
    let amountMinor: number | null = null;
    if (signedMinor === null || signedMinor === 0) {
      errors.push(rawAmount ? `Invalid amount "${rawAmount}"` : 'Missing amount');
    } else {
      amountMinor = Math.abs(signedMinor);
    }

    let type = normalizeTransactionType(rawType, rawAmount);
    if (!type && signedMinor !== null) {
      if (signedMinor < 0) {
        type = 'expense';
      }
    }
    if (!type) {
      errors.push(rawType ? `Invalid type "${rawType}" (use income/expense)` : 'Missing type (income/expense)');
    }

    const category = rawCat || (type === 'income' ? 'Other Income' : 'Other');

    let importHash: string | null = null;
    let isDuplicate = false;
    let duplicateReason: string | null = null;

    if (errors.length === 0 && parsedDate && type && amountMinor !== null) {
      importHash = computeImportHash(parsedDate, rawDesc, type, amountMinor);
      if (existingHashes.has(importHash)) {
        isDuplicate = true;
        duplicateReason = 'Matches an existing transaction';
      } else if (seenInFile.has(importHash)) {
        isDuplicate = true;
        duplicateReason = 'Duplicate row within this CSV file';
      } else {
        seenInFile.add(importHash);
      }
    }

    return {
      rowIndex: idx + 1,
      raw,
      date: parsedDate,
      description: rawDesc,
      type,
      category,
      amountMinor,
      notes: rawNotes,
      importHash,
      errors,
      isDuplicate,
      duplicateReason,
      selected: errors.length === 0 && !isDuplicate,
    };
  });
}

function escapeCsvCell(value: string): string {
  // Guard against spreadsheet formula injection on export
  const needsFormulaGuard = /^[=+\-@\t\r]/.test(value);
  const safe = needsFormulaGuard ? `'${value}` : value;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportTransactionsToCsv(transactions: Transaction[]): string {
  const header = ['date', 'description', 'type', 'category', 'amount', 'notes'].join(',');
  const lines = transactions.map((t) =>
    [
      t.transaction_date,
      escapeCsvCell(t.description),
      t.type,
      escapeCsvCell(t.category),
      minorToInputString(t.amount_minor),
      escapeCsvCell(t.notes ?? ''),
    ].join(',')
  );
  return [header, ...lines].join('\n');
}
