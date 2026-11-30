import { addDays, daysBetween, getBudgetCycle } from './calendar';
import { computeBudgetStatus, getBudgetLimits, getDashboardBudget } from './budget';
import { toLocalDateKey } from './summary';
import type { BudgetConfig, Expense } from './types';

export function dailyBudgetForDays(available: number, days: number) {
  return Math.floor(Math.max(0, available) / days);
}

export function computeFinancialPlan(
  expenses: readonly Expense[],
  settings: BudgetConfig,
  balance: number,
  now = new Date()
) {
  const today = toLocalDateKey(now);
  const config = { ...settings, ...getDashboardBudget(getBudgetLimits(settings)) };
  const cycle = getBudgetCycle(config, today);
  if (!cycle) return null;
  const { budgetCentavos } = config;
  const day = daysBetween(cycle.start, today) + 1;
  const daysRemaining = daysBetween(today, cycle.end);
  let spentBeforeToday = 0;
  let spentToday = 0;
  let recordedFuture = 0;
  const spendingDays = new Set<string>();
  for (const expense of expenses) {
    if (expense.spentAt < cycle.start || expense.spentAt > cycle.end) continue;
    if (expense.spentAt <= today && expense.amountCentavos > 0) spendingDays.add(expense.spentAt);
    if (expense.spentAt < today) spentBeforeToday += expense.amountCentavos;
    else if (expense.spentAt === today) spentToday += expense.amountCentavos;
    else recordedFuture += expense.amountCentavos;
  }

  const spentToDate = spentBeforeToday + spentToday;
  const cycleSpent = spentToDate + recordedFuture;
  const status = computeBudgetStatus(budgetCentavos, cycleSpent);
  const budget = {
    initialDaily: budgetCentavos / cycle.length,
    remaining: status.remainingCentavos,
    utilization: status.utilizationRatio,
    todayAllowance: Math.max(0, budgetCentavos - spentBeforeToday - recordedFuture) / (daysRemaining + 1),
    adjustedDaily: daysRemaining ? Math.max(0, status.remainingCentavos) / daysRemaining : null,
  };
  const dailyRemaining = Math.max(0, budget.todayAllowance - spentToday);
  const averageDaily = spentToDate / day;
  const additionalSpend = Math.max(0, spentToDate * daysRemaining / day - recordedFuture);
  const forecast = averageDaily > 0 || !daysRemaining ? {
    projectedExpenses: cycleSpent + additionalSpend,
    projectedBalance: balance - additionalSpend,
  } : null;

  function exhaustionDate(available: number) {
    if (available <= 0) return today;
    const required = (available + recordedFuture) * day;
    if (!spentToDate || required > spentToDate * daysRemaining) return null;
    const daysUntil = Math.ceil(required / spentToDate);
    return addDays(today, daysUntil);
  }

  return {
    cycle,
    balance,
    daysRemaining,
    spendingDays: spendingDays.size,
    period: config.budgetPeriod,
    cycleSpent,
    spentToday,
    budget,
    dailyRemaining,
    averageDaily,
    forecast,
    shortage: forecast ? Math.max(0, -forecast.projectedBalance) : null,
    affordableToday: Math.min(dailyRemaining, Math.max(0, balance)),
    dynamicDailyBudget: dailyBudgetForDays(Math.min(balance, budget.remaining), daysRemaining + 1),
    dailyFundsLimit: daysRemaining ? Math.floor(Math.max(0, balance) / daysRemaining) : null,
    budgetExhaustion: exhaustionDate(budget.remaining),
    balanceDepletion: exhaustionDate(balance),
  };
}
