import type { Expense, IncomeEntry, WalletBalance } from './types';

export function isSampleExpense(expense: Expense): boolean {
  return expense.id.startsWith('exp-sample-');
}

export function parseWalletAmount(input: string, fractionDigits = 2): number | null {
  const match = /^(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d{1,2}))?$/.exec(input.trim());
  if (!match || (match[2]?.length ?? 0) > fractionDigits) return null;

  const units = Number(match[1].replace(/,/g, ''));
  const cents = Number((match[2] ?? '').padEnd(2, '0'));
  const amount = units * 100 + cents;
  return Number.isSafeInteger(amount) ? amount : null;
}

export function getWalletTotals(
  wallet: WalletBalance | null,
  expenses: readonly Expense[],
  income: readonly IncomeEntry[] = []
) {
  const setAt = wallet?.setAt ? Date.parse(wallet.setAt) : -Infinity;
  const spent = expenses.reduce((total, expense) => {
    return !isSampleExpense(expense) && Date.parse(expense.createdAt) > setAt
      ? total + expense.amountCentavos
      : total;
  }, 0);

  const earned = income.reduce((total, entry) => (
    Date.parse(entry.createdAt) > setAt ? total + entry.amountCentavos : total
  ), 0);

  return { spent, earned, remaining: (wallet?.amountCentavos ?? 0) + earned - spent };
}

/**
 * Computes Current Balance directly from financial transaction records (Earnings - Expenses).
 */
export function computeBalanceCentavos(
  expenses: readonly Expense[],
  income: readonly IncomeEntry[] = []
): number {
  return computeTransactionTotals(expenses, income).balance;
}

export function computeTransactionTotals(expenses: readonly Expense[], income: readonly IncomeEntry[]) {
  const earned = income.reduce((total, entry) => total + entry.amountCentavos, 0);
  const spent = expenses.reduce((total, expense) => total + expense.amountCentavos, 0);
  return { earned, spent, balance: earned - spent };
}

/** Store an opening offset so later edits and deletions also change the balance. */
export function createWalletBalance(amountCentavos: number, expenses: readonly Expense[], income: readonly IncomeEntry[]): WalletBalance {
  return { amountCentavos: amountCentavos - getWalletTotals(null, expenses, income).remaining, setAt: '' };
}
