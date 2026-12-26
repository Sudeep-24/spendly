'use client';

import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { useFinance } from '@/components/providers/finance-provider';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import {
  autoDetectColumnMapping,
  parseCsvText,
  SAMPLE_CSV_CONTENT,
  validateCsvRows,
} from '@/lib/csv';
import { formatCurrency } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type { CsvColumnKey, CsvColumnMapping, ParsedCsvRow } from '@/types/finance';

interface CsvImportModalProps {
  open: boolean;
  onClose: () => void;
}

const REQUIRED_FIELDS: { key: CsvColumnKey; label: string; required: boolean }[] = [
  { key: 'date', label: 'Date', required: true },
  { key: 'description', label: 'Description', required: true },
  { key: 'type', label: 'Type (income/expense)', required: false },
  { key: 'category', label: 'Category', required: false },
  { key: 'amount', label: 'Amount', required: true },
  { key: 'notes', label: 'Notes', required: false },
];

export function CsvImportModal({ open, onClose }: CsvImportModalProps) {
  const { transactions, importTransactions, currency } = useFinance();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<'upload' | 'preview' | 'summary'>('upload');
  const [fileName, setFileName] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [mapping, setMapping] = useState<CsvColumnMapping>({
    date: '',
    description: '',
    type: '',
    category: '',
    amount: '',
    notes: '',
  });
  const [selectedOverrides, setSelectedOverrides] = useState<Record<number, boolean>>({});
  const [importing, setImporting] = useState(false);
  const [summaryStats, setSummaryStats] = useState({
    imported: 0,
    skippedInvalid: 0,
    skippedDuplicate: 0,
    skippedUnchecked: 0,
  });

  const resetState = () => {
    setStep('upload');
    setFileName('');
    setHeaders([]);
    setRawRows([]);
    setParseErrors([]);
    setSelectedOverrides({});
    setMapping({ date: '', description: '', type: '', category: '', amount: '', notes: '' });
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_CSV_CONTENT], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'spendly-sample-transactions.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Sample CSV template downloaded');
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      toast.error('Please select a valid .csv file.');
      return;
    }

    const text = await file.text();
    const parsed = parseCsvText(text);

    if (parsed.headers.length === 0 || parsed.rows.length === 0) {
      toast.error('The selected CSV file is empty or missing a header row.');
      return;
    }

    setFileName(file.name);
    setHeaders(parsed.headers);
    setRawRows(parsed.rows);
    setParseErrors(parsed.parseErrors);
    setMapping(autoDetectColumnMapping(parsed.headers));
    setSelectedOverrides({});
    setStep('preview');
  };

  const validatedRows: ParsedCsvRow[] = useMemo(() => {
    if (rawRows.length === 0) return [];
    const base = validateCsvRows(rawRows, mapping, transactions);
    return base.map((r) => ({
      ...r,
      selected:
        r.errors.length > 0
          ? false
          : selectedOverrides[r.rowIndex] !== undefined
          ? selectedOverrides[r.rowIndex]
          : r.selected,
    }));
  }, [rawRows, mapping, transactions, selectedOverrides]);

  const counts = useMemo(() => {
    let valid = 0;
    let invalid = 0;
    let duplicate = 0;
    let selected = 0;
    for (const r of validatedRows) {
      if (r.errors.length > 0) invalid += 1;
      else if (r.isDuplicate) duplicate += 1;
      else valid += 1;
      if (r.selected) selected += 1;
    }
    return { valid, invalid, duplicate, selected };
  }, [validatedRows]);

  const toggleRow = (row: ParsedCsvRow) => {
    if (row.errors.length > 0) return;
    setSelectedOverrides((prev) => ({ ...prev, [row.rowIndex]: !row.selected }));
  };

  const handleConfirmImport = async () => {
    const toImport = validatedRows.filter(
      (r) => r.selected && r.errors.length === 0 && r.date && r.type && r.amountMinor
    );
    if (toImport.length === 0) {
      toast.error('Select at least one valid row to import.');
      return;
    }

    setImporting(true);
    try {
      const count = await importTransactions(
        toImport.map((r) => ({
          description: r.description,
          amount_minor: r.amountMinor!,
          type: r.type!,
          category: r.category,
          transaction_date: r.date!,
          notes: r.notes || null,
          import_hash: r.importHash,
        }))
      );

      setSummaryStats({
        imported: count,
        skippedInvalid: counts.invalid,
        skippedDuplicate: validatedRows.filter((r) => r.isDuplicate && !r.selected).length,
        skippedUnchecked: validatedRows.filter(
          (r) => r.errors.length === 0 && !r.isDuplicate && !r.selected
        ).length,
      });
      setStep('summary');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Import Transactions from CSV"
      description="Preview rows, map headers, catch errors, and skip duplicates before saving."
      maxWidthClass="max-w-4xl"
    >
      {step === 'upload' && (
        <div className="space-y-5">
          <div
            className="rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-10 text-center flex flex-col items-center justify-center gap-3 hover:border-emerald-500/60 transition-colors cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFileChange(e.dataTransfer.files?.[0]);
            }}
          >
            <span className="h-12 w-12 rounded-2xl bg-emerald-500/12 text-emerald-500 flex items-center justify-center">
              <Upload className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[var(--fg-primary)]">
                Drop your CSV file here or click to browse
              </p>
              <p className="text-xs text-[var(--fg-muted)] mt-1">
                Expected columns: <code className="px-1 py-0.5 rounded bg-[var(--bg-surface)]">date,description,type,category,amount</code> (optional: <code className="px-1 py-0.5 rounded bg-[var(--bg-surface)]">notes</code>)
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-4 py-3">
            <div className="flex items-center gap-2.5 text-xs text-[var(--fg-secondary)]">
              <FileSpreadsheet className="h-4 w-4 text-emerald-500 shrink-0" />
              <span>
                Need an example? Download the Spendly sample template. Supports{' '}
                <strong>YYYY-MM-DD</strong>, <strong>DD/MM/YYYY</strong>, and{' '}
                <strong>DD MMM YYYY</strong> dates.
              </span>
            </div>
            <Button variant="secondary" size="sm" onClick={handleDownloadSample}>
              <Download className="h-3.5 w-3.5" />
              Sample CSV
            </Button>
          </div>
        </div>
      )}

      {step === 'preview' && (
        <div className="space-y-5">
          {/* Column Mapping */}
          <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <p className="text-xs font-semibold text-[var(--fg-primary)]">
                  Column Mapping — <span className="font-normal text-[var(--fg-muted)]">{fileName}</span>
                </p>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  Adjust if your bank statement CSV uses different column names.
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={resetState}>
                Choose another file
              </Button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {REQUIRED_FIELDS.map((field) => (
                <div key={field.key}>
                  <label className="block text-[11px] font-medium text-[var(--fg-secondary)] mb-1">
                    {field.label} {field.required && <span className="text-red-500">*</span>}
                  </label>
                  <select
                    value={mapping[field.key]}
                    onChange={(e) => {
                      setMapping((prev) => ({ ...prev, [field.key]: e.target.value }));
                      setSelectedOverrides({});
                    }}
                    className="w-full h-9 px-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="">— Not mapped —</option>
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          {parseErrors.length > 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-500">
              <p className="font-semibold">CSV Parser Notices ({parseErrors.length})</p>
              <p className="text-[var(--fg-secondary)] mt-0.5">{parseErrors[0]}</p>
            </div>
          )}

          {/* Status Counts */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 text-emerald-500 px-3 py-1 font-medium">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {counts.valid} valid
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/12 text-amber-500 px-3 py-1 font-medium">
              <Copy className="h-3.5 w-3.5" />
              {counts.duplicate} potential duplicates
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/12 text-red-500 px-3 py-1 font-medium">
              <AlertCircle className="h-3.5 w-3.5" />
              {counts.invalid} invalid rows
            </span>
            <span className="ml-auto text-[var(--fg-muted)] font-medium">
              {counts.selected} selected for import
            </span>
          </div>

          {/* Preview Table */}
          <div className="max-h-[320px] overflow-auto rounded-xl border border-[var(--border-subtle)]">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">
                <tr>
                  <th className="py-2.5 px-3 w-10">Pick</th>
                  <th className="py-2.5 px-2">Row</th>
                  <th className="py-2.5 px-2">Date</th>
                  <th className="py-2.5 px-2">Description</th>
                  <th className="py-2.5 px-2">Type</th>
                  <th className="py-2.5 px-2">Category</th>
                  <th className="py-2.5 px-2 text-right">Amount</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {validatedRows.map((row) => (
                  <tr
                    key={row.rowIndex}
                    className={cn(
                      row.errors.length > 0 && 'bg-red-500/[0.06]',
                      row.isDuplicate && row.errors.length === 0 && 'bg-amber-500/[0.06]'
                    )}
                  >
                    <td className="py-2 px-3">
                      <input
                        type="checkbox"
                        checked={row.selected}
                        disabled={row.errors.length > 0}
                        onChange={() => toggleRow(row)}
                        aria-label={`Select row ${row.rowIndex}`}
                        className="rounded accent-emerald-500 cursor-pointer disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="py-2 px-2 text-[var(--fg-muted)] tabular-nums">{row.rowIndex}</td>
                    <td className="py-2 px-2 whitespace-nowrap tabular-nums">
                      {row.date ?? <span className="text-red-500">Invalid</span>}
                    </td>
                    <td className="py-2 px-2 max-w-[190px] truncate">{row.description || '—'}</td>
                    <td className="py-2 px-2 capitalize">{row.type ?? '—'}</td>
                    <td className="py-2 px-2">{row.category}</td>
                    <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                      {row.amountMinor !== null
                        ? formatCurrency(row.amountMinor, currency)
                        : '—'}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {row.errors.length > 0 ? (
                        <span className="text-red-500 font-medium" title={row.errors.join('; ')}>
                          {row.errors[0]}
                        </span>
                      ) : row.isDuplicate ? (
                        <span className="text-amber-500 font-medium" title={row.duplicateReason ?? ''}>
                          Duplicate
                        </span>
                      ) : (
                        <span className="text-emerald-500 font-medium">Ready</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <Button variant="secondary" onClick={handleClose} disabled={importing}>
              Cancel
            </Button>
            <Button
              onClick={handleConfirmImport}
              disabled={importing || counts.selected === 0}
            >
              {importing
                ? 'Importing…'
                : `Import ${counts.selected} Transaction${counts.selected === 1 ? '' : 's'}`}
            </Button>
          </div>
        </div>
      )}

      {step === 'summary' && (
        <div className="space-y-5 text-center py-4">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-[var(--fg-primary)]">Import Complete</h3>
            <p className="text-sm text-[var(--fg-muted)] mt-1">
              Valid transactions have been added to your Spendly ledger.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3">
              <p className="text-[11px] text-emerald-500 font-medium">Imported</p>
              <p className="text-xl font-semibold tabular-nums mt-0.5">{summaryStats.imported}</p>
            </div>
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3">
              <p className="text-[11px] text-amber-500 font-medium">Duplicates Skipped</p>
              <p className="text-xl font-semibold tabular-nums mt-0.5">{summaryStats.skippedDuplicate}</p>
            </div>
            <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-3">
              <p className="text-[11px] text-red-500 font-medium">Invalid Skipped</p>
              <p className="text-xl font-semibold tabular-nums mt-0.5">{summaryStats.skippedInvalid}</p>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3">
              <p className="text-[11px] text-[var(--fg-muted)] font-medium">Unchecked</p>
              <p className="text-xl font-semibold tabular-nums mt-0.5">{summaryStats.skippedUnchecked}</p>
            </div>
          </div>
          <Button onClick={handleClose}>Done</Button>
        </div>
      )}
    </Modal>
  );
}
