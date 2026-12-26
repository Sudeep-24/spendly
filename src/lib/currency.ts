import type { CurrencyCode, TransactionType } from '@/types/finance';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  name: string;
  locale: string;
  minorUnitName: string;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: {
    code: 'INR',
    symbol: '₹',
    name: 'Indian Rupee',
    locale: 'en-IN',
    minorUnitName: 'paise',
  },
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    locale: 'en-US',
    minorUnitName: 'cents',
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    name: 'Euro',
    locale: 'en-IE',
    minorUnitName: 'cents',
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    name: 'British Pound',
    locale: 'en-GB',
    minorUnitName: 'pence',
  },
};

/**
 * Parses a monetary string or number into exact integer minor units (100 minor = 1 major).
 * Uses string arithmetic rather than floating-point multiplication to avoid precision drift.
 * Returns null if invalid, non-positive (unless allowZero is set), or exceeds 2 decimal places.
 */
export function parseAmountToMinor(
  input: string | number,
  options?: { allowZero?: boolean; allowNegative?: boolean }
): number | null {
  const allowZero = options?.allowZero ?? false;
  const allowNegative = options?.allowNegative ?? false;

  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return null;
    // Convert safely without scientific notation
    input = input.toFixed(2).replace(/\.00$/, '');
  }

  if (typeof input !== 'string') return null;

  // Strip currency symbols, spaces, and thousands separators
  let cleaned = input
    .trim()
    .replace(/[₹$€£,\s]/g, '')
    .replace(/^(INR|USD|EUR|GBP)/i, '')
    .trim();

  if (!cleaned) return null;

  let isNegative = false;
  if (cleaned.startsWith('(') && cleaned.endsWith(')')) {
    isNegative = true;
    cleaned = cleaned.slice(1, -1).trim();
  } else if (cleaned.startsWith('-')) {
    isNegative = true;
    cleaned = cleaned.slice(1).trim();
  } else if (cleaned.startsWith('+')) {
    cleaned = cleaned.slice(1).trim();
  }

  if (isNegative && !allowNegative) return null;

  // Strictly match digits with optional decimal part of 1-2 digits
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }

  const [wholePart, fracPart = ''] = cleaned.split('.');
  const paddedFrac = fracPart.padEnd(2, '0');
  const whole = Number(wholePart);
  const frac = Number(paddedFrac);

  if (!Number.isSafeInteger(whole) || !Number.isSafeInteger(frac)) return null;

  const minor = whole * 100 + frac;
  if (!Number.isSafeInteger(minor)) return null;

  const signedMinor = isNegative ? -minor : minor;
  if (signedMinor === 0 && !allowZero) return null;
  if (signedMinor < 0 && !allowNegative) return null;

  return signedMinor;
}

/**
 * Converts integer minor units to a major-unit number for chart rendering only.
 */
export function minorToMajorNumber(amountMinor: number): number {
  return Math.round(amountMinor) / 100;
}

/**
 * Converts integer minor units to an editable decimal string (no grouping separators).
 */
export function minorToInputString(amountMinor: number): string {
  const value = Math.round(amountMinor) / 100;
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

/**
 * Formats integer minor units as localized currency (default INR with Indian grouping).
 */
export function formatCurrency(
  amountMinor: number,
  currency: CurrencyCode = 'INR',
  options?: {
    compact?: boolean;
    signed?: boolean;
    type?: TransactionType;
    showDecimals?: boolean;
  }
): string {
  const cfg = CURRENCIES[currency] ?? CURRENCIES.INR;
  const isNegative = amountMinor < 0;
  const absMajor = Math.abs(Math.round(amountMinor)) / 100;

  let formatted: string;
  if (options?.compact) {
    if (currency === 'INR') {
      if (absMajor >= 1_00_00_000) {
        formatted = `${cfg.symbol}${(absMajor / 1_00_00_000).toFixed(absMajor % 1_00_00_000 === 0 ? 0 : 1)}Cr`;
      } else if (absMajor >= 1_00_000) {
        formatted = `${cfg.symbol}${(absMajor / 1_00_000).toFixed(absMajor % 1_00_000 === 0 ? 0 : 1)}L`;
      } else if (absMajor >= 1_000) {
        formatted = `${cfg.symbol}${(absMajor / 1_000).toFixed(absMajor >= 10_000 ? 0 : 1)}k`;
      } else {
        formatted = `${cfg.symbol}${Math.round(absMajor)}`;
      }
    } else {
      formatted = new Intl.NumberFormat(cfg.locale, {
        style: 'currency',
        currency: cfg.code,
        notation: 'compact',
        maximumFractionDigits: 1,
      }).format(absMajor);
    }
  } else {
    const showDecimals = options?.showDecimals ?? true;
    formatted = new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency: cfg.code,
      minimumFractionDigits: showDecimals ? 2 : 0,
      maximumFractionDigits: showDecimals ? 2 : 0,
    }).format(absMajor);
  }

  if (options?.type === 'income') {
    return `+${formatted}`;
  }
  if (options?.type === 'expense') {
    return `-${formatted}`;
  }
  if (isNegative) {
    return `-${formatted}`;
  }
  if (options?.signed && amountMinor > 0) {
    return `+${formatted}`;
  }
  return formatted;
}

/**
 * Splits a formatted currency string into main integer portion and muted fractional suffix (e.g., ".00").
 */
export function splitCurrencyParts(
  amountMinor: number,
  currency: CurrencyCode = 'INR'
): { main: string; fraction: string } {
  const full = formatCurrency(amountMinor, currency, { showDecimals: true });
  const dotIndex = full.lastIndexOf('.');
  if (dotIndex === -1) {
    return { main: full, fraction: '' };
  }
  return {
    main: full.slice(0, dotIndex),
    fraction: full.slice(dotIndex),
  };
}

/**
 * Formats an axis tick cleanly in major units.
 */
export function formatAxisAmount(majorValue: number, currency: CurrencyCode = 'INR'): string {
  return formatCurrency(Math.round(majorValue * 100), currency, { compact: true });
}
