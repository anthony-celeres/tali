import type { Expense, IncomeEntry } from './types';

export type LedgerEntry =
  | { kind: 'expense'; date: string; record: Expense }
  | { kind: 'income'; date: string; record: IncomeEntry };

export function groupLedgerEntries(expenses: readonly Expense[], income: readonly IncomeEntry[]) {
  const entries: LedgerEntry[] = [
    ...expenses.map((record) => ({ kind: 'expense' as const, date: record.spentAt, record })),
    ...income.map((record) => ({ kind: 'income' as const, date: record.receivedAt, record })),
  ];
  entries.sort((a, b) => (
    b.date.localeCompare(a.date) || b.record.createdAt.localeCompare(a.record.createdAt)
  ));

  const groups = new Map<string, LedgerEntry[]>();
  for (const entry of entries) {
    const group = groups.get(entry.date);
    if (group) group.push(entry);
    else groups.set(entry.date, [entry]);
  }
  return Array.from(groups, ([date, rows]) => ({ date, rows }));
}
