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

export function escapeCsvField(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportTransactionsToCsv(transactions: Transaction[]): string {
  const lines: string[] = [TRANSACTION_CSV_HEADERS.join(',')];
  const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date));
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
  const expected = [...TRANSACTION_CSV_HEADERS];
  const headerMatches =
    header.length === expected.length &&
    expected.every((col, idx) => header[idx] === col);

  if (!headerMatches) {
    return {
      imported: [],
      skippedDuplicates: 0,
      rejected: [],
      headerError: `Invalid CSV headers. Expected exact columns: ${TRANSACTION_CSV_HEADERS.join(',')}`,
    };
  }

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

    if (cols.length !== 5) {
      rejected.push({
        rowNumber,
        reason: `Expected 5 columns, found ${cols.length}.`,
        rawPreview,
      });
      continue;
    }

    const date = cols[0].trim();
    const rawType = cols[1].trim().toLowerCase();
    const rawCategory = cols[2].trim();
    const rawAmount = cols[3].trim();
    const note = cols[4].trim();

    if (!isValidDateString(date)) {
      rejected.push({
        rowNumber,
        reason: `Invalid calendar date "${date}". Use YYYY-MM-DD.`,
        rawPreview,
      });
      continue;
    }

    if (rawType !== 'expense' && rawType !== 'income') {
      rejected.push({
        rowNumber,
        reason: `Invalid type "${cols[1].trim()}". Must be "expense" or "income".`,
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
      recurring: false,
    });
  }

  return {
    imported,
    skippedDuplicates,
    rejected,
  };
}
