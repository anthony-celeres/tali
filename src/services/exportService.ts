import type { Category, CurrencyCode, Expense, IncomeEntry } from '@/src/domain/types';

function escapeCsvCell(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function formatCsvAmount(amountCentavos: number, currency: CurrencyCode): string {
  return (amountCentavos / 100).toFixed(currency === 'JPY' ? 0 : 2);
}

/**
 * Generates a clean CSV string containing both earnings and expenses, sorted newest first.
 */
export function buildTransactionsCsv(
  expenses: Expense[],
  income: IncomeEntry[],
  categories: Category[],
  currency: CurrencyCode
): string {
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const header = ['Date', 'Type', 'Category / Source', 'Amount', 'Currency', 'Note', 'ID'].join(',');

  const entries = [
    ...expenses.map((e) => ({
      date: e.spentAt,
      row: [
        e.spentAt,
        'Expense',
        escapeCsvCell(categoryMap.get(e.categoryId) ?? 'Other'),
        formatCsvAmount(e.amountCentavos, currency),
        currency,
        escapeCsvCell(e.note),
        e.id,
      ].join(','),
    })),
    ...income.map((i) => ({
      date: i.receivedAt,
      row: [
        i.receivedAt,
        'Earning',
        escapeCsvCell(i.source || 'Earning'),
        formatCsvAmount(i.amountCentavos, currency),
        currency,
        '',
        i.id,
      ].join(','),
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return [header, ...entries.map((entry) => entry.row)].join('\n');
}
