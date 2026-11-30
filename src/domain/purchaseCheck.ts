import { addDays } from './calendar';
import { dailyBudgetForDays } from './financialPlan';

export function getPurchaseAllowance(dynamicDailyBudget: number, spentToday: number, dailyBudget: number) {
  const dailyRemaining = dailyBudget > 0 ? Math.max(0, dailyBudget - spentToday) : null;
  return { dailyRemaining, amount: dailyRemaining ?? dynamicDailyBudget };
}

export function checkPurchase(amount: number, balance: number, allowance?: number) {
  const funds = Math.max(0, balance);
  const comfortableLimit = Math.min(funds, allowance ?? funds);
  if (amount > funds) return { result: 'funds' as const, difference: amount - funds, comfortableLimit };
  if (amount > comfortableLimit) return { result: 'allowance' as const, difference: amount - comfortableLimit, comfortableLimit };
  return { result: 'fits' as const, remaining: comfortableLimit - amount, comfortableLimit };
}

export function projectPurchase(amount: number, balance: number, remainingBudget: number, daysAfterToday: number, cycleEnd: string, spentToday: number) {
  const cashAfterPurchase = balance - amount;
  const budgetAfterPurchase = remainingBudget - amount;
  const dailyPace = spentToday + amount;
  const daysUntilShort = (remaining: number) => remaining < 0 ? 0 : 1 + Math.floor(remaining / dailyPace);
  const cashShortfall = daysUntilShort(cashAfterPurchase);
  const budgetShortfall = daysUntilShort(budgetAfterPurchase);
  const daysUntilShortfall = Math.min(cashShortfall, budgetShortfall);
  const cause: 'cash' | 'budget' | 'both' = cashShortfall === budgetShortfall ? 'both' : cashShortfall < budgetShortfall ? 'cash' : 'budget';
  return {
    adjustedDailyBudget: dailyBudgetForDays(Math.min(cashAfterPurchase, budgetAfterPurchase), daysAfterToday + 1),
    dailyPace,
    shortfall: daysUntilShortfall <= daysAfterToday
      ? { date: addDays(cycleEnd, daysUntilShortfall - daysAfterToday), cause, isToday: daysUntilShortfall === 0 }
      : null,
  };
}
