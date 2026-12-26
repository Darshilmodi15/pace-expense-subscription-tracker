import {
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type Subscription,
  type Transaction,
  type TransactionCategory,
  type TransactionType,
} from './types';
import { isValidDateString } from './dates';
import { formatPaiseForCsv, parseRupeesInput } from './money';

export const TRANSACTION_CSV_HEADERS = ['date', 'type', 'category', 'amount', 'note'] as const;
export const SUBSCRIPTION_CSV_HEADERS = [
  'name',
  'amount',
  'cycle',
  'category',
  'nextRenewalDate',
  'status',
] as const;

/**
 * Neutralizes spreadsheet formula injection by prefixing cells beginning with =, +, -, @ with a single quote.
 */
export function sanitizeCsvFormulaCell(value: string): string {
  if (/^[=+\-@]/.test(value)) {
    return `'${value}`;
  }
  return value;
}

export function escapeCsvField(value: string): string {
  const safe = sanitizeCsvFormulaCell(value);
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export interface ExportCsvOptions {
  excludeTransfers?: boolean;
}

export function exportTransactionsToCsv(
  transactions: Transaction[],
  options: ExportCsvOptions = {}
): string {
  const { excludeTransfers = true } = options;
  const lines: string[] = [TRANSACTION_CSV_HEADERS.join(',')];
  const filtered = excludeTransfers
    ? transactions.filter((tx) => tx.type !== 'transfer')
    : transactions;
  const sorted = [...filtered].sort((a, b) => b.date.localeCompare(a.date));
  for (const tx of sorted) {
    const row = [
      tx.date,
      tx.type,
      tx.category,
      formatPaiseForCsv(tx.amountPaise),
      tx.note,
    ].map(escapeCsvField);
    lines.push(row.join(','));
  }
  return lines.join('\r\n');
}

export function exportSubscriptionsToCsv(subscriptions: Subscription[]): string {
  const lines: string[] = [SUBSCRIPTION_CSV_HEADERS.join(',')];
  for (const sub of subscriptions) {
    const row = [
      sub.name,
      formatPaiseForCsv(sub.amountPaise),
      sub.cycle,
      sub.category,
      sub.nextRenewalDate,
      sub.status,
    ].map(escapeCsvField);
    lines.push(row.join(','));
  }
  return lines.join('\r\n');
}

/**
 * RFC-4180 compliant CSV parser handling quoted fields, escaped quotes (""),
 * embedded commas, and CRLF/LF line endings.
 */
export function parseCsvRows(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, ''); // strip UTF-8 BOM
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"') {
        if (next === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField);
      currentField = '';
    } else if (ch === '\r') {
      if (next === '\n') i += 1;
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else if (ch === '\n') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows.filter((r) => !(r.length === 1 && r[0].trim() === ''));
}

export interface CsvRejection {
  rowNumber: number; // 1-indexed file row (header is row 1)
  reason: string;
  rawPreview: string;
}

export interface CsvImportResult {
  imported: Transaction[];
  skippedDuplicates: number;
  rejected: CsvRejection[];
  headerError?: string;
}

function makeDuplicateKey(
  date: string,
  type: TransactionType,
  category: TransactionCategory,
  amountPaise: number,
  note: string
): string {
  return `${date}\u0000${type}\u0000${category}\u0000${amountPaise}\u0000${note}`;
}

const EXPENSE_CAT_LOOKUP = new Map<string, ExpenseCategory>(
  EXPENSE_CATEGORIES.map((c) => [c.toLowerCase(), c])
);

export function importTransactionsFromCsv(
  csvText: string,
  existingTransactions: Transaction[],
  idFactory: (index: number) => string = (idx) =>
    `csv-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`
): CsvImportResult {
  const rows = parseCsvRows(csvText);
  if (rows.length === 0) {
    return {
      imported: [],
      skippedDuplicates: 0,
      rejected: [],
      headerError: 'CSV file is empty.',
    };
  }

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const colIndex = new Map<string, number>();
  header.forEach((col, idx) => {
    if (!colIndex.has(col)) colIndex.set(col, idx);
  });

  const missingCols = TRANSACTION_CSV_HEADERS.filter((req) => !colIndex.has(req));
  if (missingCols.length > 0) {
    return {
      imported: [],
      skippedDuplicates: 0,
      rejected: [],
      headerError: `Missing required CSV columns: ${missingCols.join(', ')}. Expected: ${TRANSACTION_CSV_HEADERS.join(', ')}`,
    };
  }

  const dateIdx = colIndex.get('date')!;
  const typeIdx = colIndex.get('type')!;
  const categoryIdx = colIndex.get('category')!;
  const amountIdx = colIndex.get('amount')!;
  const noteIdx = colIndex.get('note')!;
  const recurringIdx = colIndex.get('recurring');
  const minCols = Math.max(dateIdx, typeIdx, categoryIdx, amountIdx, noteIdx) + 1;

  const seenKeys = new Set<string>(
    existingTransactions.map((tx) =>
      makeDuplicateKey(tx.date, tx.type, tx.category, tx.amountPaise, tx.note.trim())
    )
  );

  const imported: Transaction[] = [];
  const rejected: CsvRejection[] = [];
  let skippedDuplicates = 0;

  for (let i = 1; i < rows.length; i += 1) {
    const rowNumber = i + 1;
    const cols = rows[i];
    const rawPreview = cols.join(', ').slice(0, 80);

    if (cols.length < minCols) {
      rejected.push({
        rowNumber,
        reason: `Expected at least ${minCols} columns, found ${cols.length}.`,
        rawPreview,
      });
      continue;
    }

    const date = cols[dateIdx].trim();
    const rawType = cols[typeIdx].trim().toLowerCase();
    const rawCategory = cols[categoryIdx].trim();
    const rawAmount = cols[amountIdx].trim();
    const note = cols[noteIdx].trim();
    const rawRecurring =
      recurringIdx !== undefined && recurringIdx < cols.length
        ? cols[recurringIdx].trim().toLowerCase()
        : '';
    const recurring =
      rawRecurring === 'yes' || rawRecurring === 'true' || rawRecurring === '1';

    if (!isValidDateString(date)) {
      rejected.push({
        rowNumber,
        reason: `Invalid calendar date "${date}". Use YYYY-MM-DD.`,
        rawPreview,
      });
      continue;
    }

    if (rawType !== 'expense' && rawType !== 'income' && rawType !== 'transfer') {
      rejected.push({
        rowNumber,
        reason: `Invalid type "${cols[typeIdx].trim()}". Must be "expense", "income", or "transfer".`,
        rawPreview,
      });
      continue;
    }
    const type: TransactionType = rawType;

    let category: TransactionCategory;
    if (type === 'income') {
      if (rawCategory.toLowerCase() !== 'income') {
        rejected.push({
          rowNumber,
          reason: `Category "${rawCategory}" does not match income type. Use "Income".`,
          rawPreview,
        });
        continue;
      }
      category = 'Income';
    } else if (type === 'transfer') {
      category = 'Transfer';
    } else {
      const matched = EXPENSE_CAT_LOOKUP.get(rawCategory.toLowerCase());
      if (!matched) {
        rejected.push({
          rowNumber,
          reason: `Invalid expense category "${rawCategory}". Allowed: ${EXPENSE_CATEGORIES.join(', ')}.`,
          rawPreview,
        });
        continue;
      }
      category = matched;
    }

    const amountPaise = parseRupeesInput(rawAmount, false);
    if (amountPaise === null || amountPaise <= 0) {
      rejected.push({
        rowNumber,
        reason: `Invalid amount "${rawAmount}". Must be a positive number above zero.`,
        rawPreview,
      });
      continue;
    }

    const dupKey = makeDuplicateKey(date, type, category, amountPaise, note);
    if (seenKeys.has(dupKey)) {
      skippedDuplicates += 1;
      continue;
    }

    seenKeys.add(dupKey);
    imported.push({
      id: idFactory(imported.length),
      date,
      type,
      category,
      amountPaise,
      note,
      recurring,
    });
  }

  return {
    imported,
    skippedDuplicates,
    rejected,
  };
}
