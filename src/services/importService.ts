import { isLocalDateKey } from '@/src/domain/summary';
import type { Category, CurrencyCode, Expense, IncomeEntry } from '@/src/domain/types';
import { parseWalletAmount } from '@/src/domain/wallet';

export interface ParsedCsvImport {
  newCategories: { name: string }[];
  expenses: (Omit<Expense, 'id' | 'createdAt' | 'updatedAt'> & { id?: string; categoryName: string })[];
  income: (Omit<IncomeEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string })[];
  skipped: number;
}

/** Parses RFC-4180 style CSV text into rows of string cells. */
export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  const input = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r') {
      if (input[i + 1] === '\n') i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => c.trim().length > 0));
}

/**
 * Parses a Tali-exported CSV string into expenses, earnings, and any missing categories.
 * Skips rows with invalid fields or IDs that already exist in the current ledger.
 */
export function parseTransactionsCsv(
  csvText: string,
  existingCategories: readonly Category[],
  existingExpenses: readonly Expense[],
  existingIncome: readonly IncomeEntry[],
  fallbackCurrency: CurrencyCode = 'PHP',
): ParsedCsvImport {
  const rows = parseCsvRows(csvText);
  if (rows.length === 0) {
    throw new Error('The selected CSV file is empty.');
  }

  const header = rows[0].map((col) => col.trim().toLowerCase());
  const dateIdx = header.indexOf('date');
  const typeIdx = header.indexOf('type');
  const categoryIdx = header.findIndex((h) => h === 'category / source' || h === 'category' || h === 'source');
  const amountIdx = header.indexOf('amount');
  const currencyIdx = header.indexOf('currency');
  const noteIdx = header.indexOf('note');
  const idIdx = header.indexOf('id');

  if (dateIdx === -1 || typeIdx === -1 || amountIdx === -1) {
    throw new Error('CSV must include Date, Type, and Amount columns.');
  }

  const knownExpenseIds = new Set(existingExpenses.map((e) => e.id));
  const knownIncomeIds = new Set(existingIncome.map((i) => i.id));
  const knownCategoryNames = new Set(existingCategories.map((c) => c.name.trim().toLowerCase()));
  const newCategoryNames = new Set<string>();
  const newCategories: { name: string }[] = [];
  const expenses: ParsedCsvImport['expenses'] = [];
  const income: ParsedCsvImport['income'] = [];
  let skipped = 0;

  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    const date = (row[dateIdx] ?? '').trim();
    const rawType = (row[typeIdx] ?? '').trim().toLowerCase();
    const categoryOrSource = categoryIdx >= 0 ? (row[categoryIdx] ?? '').trim() : '';
    const rawAmount = (row[amountIdx] ?? '').trim();
    const rowCurrency = (currencyIdx >= 0 ? (row[currencyIdx] ?? '').trim().toUpperCase() : fallbackCurrency) as CurrencyCode;
    const note = noteIdx >= 0 ? (row[noteIdx] ?? '').trim() : '';
    const id = idIdx >= 0 ? (row[idIdx] ?? '').trim() : '';

    if (!isLocalDateKey(date)) {
      skipped += 1;
      continue;
    }

    const fractionDigits = rowCurrency === 'JPY' ? 0 : 2;
    const amountCentavos = parseWalletAmount(rawAmount, fractionDigits);
    if (!amountCentavos) {
      skipped += 1;
      continue;
    }

    if (rawType === 'expense') {
      if (id && knownExpenseIds.has(id)) {
        skipped += 1;
        continue;
      }
      if (id) knownExpenseIds.add(id);

      const categoryName = categoryOrSource || 'Other';
      const lowerName = categoryName.toLowerCase();
      if (!knownCategoryNames.has(lowerName) && !newCategoryNames.has(lowerName)) {
        newCategoryNames.add(lowerName);
        newCategories.push({ name: categoryName });
      }

      expenses.push({
        ...(id ? { id } : {}),
        amountCentavos,
        categoryId: '',
        categoryName,
        note,
        spentAt: date,
      });
    } else if (rawType === 'earning' || rawType === 'income') {
      if (id && knownIncomeIds.has(id)) {
        skipped += 1;
        continue;
      }
      if (id) knownIncomeIds.add(id);

      income.push({
        ...(id ? { id } : {}),
        amountCentavos,
        source: categoryOrSource || 'Earning',
        receivedAt: date,
      });
    } else {
      skipped += 1;
    }
  }

  return { newCategories, expenses, income, skipped };
}
