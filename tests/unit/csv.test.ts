import { describe, expect, it } from 'vitest';
import {
  autoDetectColumnMapping,
  computeImportHash,
  exportTransactionsToCsv,
  parseCsvText,
  parseFlexibleDate,
  SAMPLE_CSV_CONTENT,
  validateCsvRows,
} from '@/lib/csv';
import type { Transaction } from '@/types/finance';

describe('CSV parsing, validation, duplicates, and export', () => {
  it('parses common date formats into ISO YYYY-MM-DD', () => {
    expect(parseFlexibleDate('2026-12-05')).toBe('2026-12-05');
    expect(parseFlexibleDate('05/12/2026')).toBe('2026-12-05');
    expect(parseFlexibleDate('12/25/2026')).toBe('2026-12-25');
    expect(parseFlexibleDate('5 Dec 2026')).toBe('2026-12-05');
    expect(parseFlexibleDate('31/02/2026')).toBeNull();
    expect(parseFlexibleDate('garbage')).toBeNull();
  });

  it('auto-detects standard and alternate CSV headers', () => {
    const mapping = autoDetectColumnMapping([
      'Txn Date',
      'Merchant Name',
      'Dr/Cr',
      'Label',
      'Amt',
      'Remarks',
    ]);
    expect(mapping).toEqual({
      date: 'Txn Date',
      description: 'Merchant Name',
      type: 'Dr/Cr',
      category: 'Label',
      amount: 'Amt',
      notes: 'Remarks',
    });
  });

  it('parses sample CSV cleanly with zero invalid rows', () => {
    const parsed = parseCsvText(SAMPLE_CSV_CONTENT);
    const mapping = autoDetectColumnMapping(parsed.headers);
    const validated = validateCsvRows(parsed.rows, mapping, []);
    expect(validated).toHaveLength(6);
    expect(validated.every((r) => r.errors.length === 0 && !r.isDuplicate && r.selected)).toBe(true);
  });

  it('flags invalid rows and detects both existing and in-file duplicates', () => {
    const existing: Pick<Transaction, 'transaction_date' | 'description' | 'type' | 'amount_minor' | 'import_hash'>[] = [
      {
        transaction_date: '2026-12-01',
        description: 'Monthly Salary',
        type: 'income',
        amount_minor: 8500000,
        import_hash: computeImportHash('2026-12-01', 'Monthly Salary', 'income', 8500000),
      },
    ];

    const csv = `date,description,type,category,amount
2026-12-01,Monthly Salary,income,Salary,85000.00
2026-12-04,Coffee Shop,expense,Food,250.50
2026-12-04,Coffee Shop,expense,Food,250.50
bad-date,Broken Row,expense,Food,100
2026-12-06,Zero Amount,expense,Food,0
2026-12-07,Bad Type,transfer,Other,500`;

    const parsed = parseCsvText(csv);
    const mapping = autoDetectColumnMapping(parsed.headers);
    const rows = validateCsvRows(parsed.rows, mapping, existing);

    // Row 1: matches existing
    expect(rows[0].isDuplicate).toBe(true);
    expect(rows[0].selected).toBe(false);
    // Row 2: valid & selected
    expect(rows[1].errors).toHaveLength(0);
    expect(rows[1].isDuplicate).toBe(false);
    expect(rows[1].selected).toBe(true);
    // Row 3: duplicate inside same file
    expect(rows[2].isDuplicate).toBe(true);
    expect(rows[2].selected).toBe(false);
    // Row 4, 5, 6: invalid
    expect(rows[3].errors.length).toBeGreaterThan(0);
    expect(rows[4].errors.length).toBeGreaterThan(0);
    expect(rows[5].errors.length).toBeGreaterThan(0);
  });

  it('guards against CSV formula injection on export', () => {
    const csv = exportTransactionsToCsv([
      {
        id: '1',
        user_id: 'u1',
        description: '=SUM(A1:A5)',
        amount_minor: 15000,
        type: 'expense',
        category: 'Other',
        transaction_date: '2026-12-10',
        notes: 'Test, with comma',
        import_hash: null,
        created_at: '',
        updated_at: '',
      },
    ]);
    expect(csv).toContain("'=SUM(A1:A5)");
    expect(csv).toContain('"Test, with comma"');
  });
});
