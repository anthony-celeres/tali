import type { Category, CategoryBreakdownItem, Expense } from './types';

/**
 * Returns YYYY-MM-DD in local device time for a given Date.
 */
export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isLocalDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/**
 * Returns YYYY-MM in local device time for a given Date.
 */
export function toMonthKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [year, month] = monthKey.split('-').map(Number);
  return toMonthKey(new Date(year, month - 1 + delta, 1));
}

export function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

/**
 * Filters expenses belonging to a specific YYYY-MM month key.
 */
export function filterExpensesByMonth(expenses: Expense[], monthKey: string): Expense[] {
  return expenses.filter((e) => e.spentAt.startsWith(monthKey));
}

/**
 * Computes total centavos for a list of expenses.
 */
export function sumExpensesCentavos(expenses: Expense[]): number {
  return expenses.reduce((sum, e) => sum + e.amountCentavos, 0);
}

/**
 * Groups expenses by category and computes totals + percentages sorted descending by spend.
 */
export function computeCategoryBreakdown(
  expenses: Expense[],
  categories: Category[]
): CategoryBreakdownItem[] {
  const total = sumExpensesCentavos(expenses);
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const totals = new Map<string, { amount: number; count: number }>();

  for (const expense of expenses) {
    const prev = totals.get(expense.categoryId) ?? { amount: 0, count: 0 };
    totals.set(expense.categoryId, {
      amount: prev.amount + expense.amountCentavos,
      count: prev.count + 1,
    });
  }

  const items: CategoryBreakdownItem[] = [];
  for (const [categoryId, stats] of totals.entries()) {
    const cat = categoryMap.get(categoryId);
    items.push({
      categoryId,
      categoryName: cat?.name ?? 'Other',
      color: cat?.color ?? '#64748B',
      icon: cat?.icon ?? 'circle-ellipsis',
      totalCentavos: stats.amount,
      percentage: total > 0 ? Math.round((stats.amount / total) * 1000) / 10 : 0,
      count: stats.count,
    });
  }

  return items.sort((a, b) => b.totalCentavos - a.totalCentavos);
}

/**
 * Groups expenses by spentAt date (YYYY-MM-DD) sorted descending (newest day first).
 */
export function groupExpensesByDate(
  expenses: Expense[]
): { dateKey: string; totalCentavos: number; items: Expense[] }[] {
  const groups = new Map<string, Expense[]>();
  for (const expense of expenses) {
    const list = groups.get(expense.spentAt) ?? [];
    list.push(expense);
    groups.set(expense.spentAt, list);
  }

  return Array.from(groups.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([dateKey, items]) => ({
      dateKey,
      totalCentavos: sumExpensesCentavos(items),
      items: [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    }));
}
