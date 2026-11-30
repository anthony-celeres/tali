import { formatCalendarDate } from './calendar';
import { getBudgetLimits } from './budget';
import type { computeFinancialPlan } from './financialPlan';
import { formatCentavos } from './money';
import type { AppSettings, Category, Expense } from './types';
import type { computeTransactionTotals } from './wallet';

export const budgetWarningThreshold = 0.8;

export interface Advisory {
  id: string;
  title: string;
  message: string;
  action: string;
  warning?: boolean;
}

export function hasForecastHistory(plan: ReturnType<typeof computeFinancialPlan>): boolean {
  return Boolean(plan && plan.daysRemaining > 0 && plan.spendingDays >= 2 && plan.forecast);
}

export function buildAdvisories(
  totals: ReturnType<typeof computeTransactionTotals>,
  plan: ReturnType<typeof computeFinancialPlan>,
  settings: AppSettings,
  expenses: readonly Expense[] = [],
  categories: readonly Category[] = []
): Advisory[] {
  const money = (value: number) => formatCentavos(Math.round(value), settings.currency);
  const advisories: Advisory[] = [];
  const add = (id: string, title: string, message: string, action: string, warning = false) => {
    advisories.push({ id, title, message, action, warning });
  };
  const { balance, earned, spent } = totals;
  const dailyLimit = getBudgetLimits(settings).daily ?? 0;
  const todayLimit = plan ? (dailyLimit > 0 ? dailyLimit : plan.budget.todayAllowance) : 0;
  const todayRemaining = plan ? Math.max(0, todayLimit - plan.spentToday) : 0;
  const affordableToday = plan ? Math.min(todayRemaining, Math.max(0, plan.balance)) : 0;

  if (balance < 0) {
    add('balance', 'Your balance is below zero', `You’ve logged ${money(-balance)} more in expenses than earnings.`, 'I’d check whether any earnings are missing from your ledger before spending more.', true);
  } else if (balance === 0 && (earned > 0 || spent > 0)) {
    add('balance', 'No funds left to spend', 'Your recorded earnings and expenses leave a zero balance.', 'Review upcoming costs before spending more.', true);
  } else if (plan && plan.balance < todayRemaining && (todayRemaining > 0 || plan.balance < 0)) {
    const context = plan.balance < balance ? ' after excluding future-dated earnings' : '';
    add('balance', 'Available funds are below today’s allowance', `Your budget leaves ${money(todayRemaining)} for today, but you have ${money(Math.max(0, plan.balance))} available${context}.`, `Keep any additional spending to ${money(affordableToday)} or less.`, true);
  }

  if (!plan) {
    if (settings.budgetCentavos > 0 && settings.budgetStartDate) {
      add('setup', 'Your budget cycle is scheduled', `Monitoring starts ${formatCalendarDate(settings.budgetStartDate)}.`, 'Keep recording transactions so your ledger is up to date when the cycle starts.');
    } else {
      add('setup', 'Set up a spending plan', earned || spent ? 'I can use what you’ve logged to help you decide what to spend next.' : 'Once you start logging money in and out, I can help you plan what to spend.', 'Set a budget to give yourself a daily spending limit.');
    }
    return advisories;
  }

  const { budget, daysRemaining, spentToday } = plan;
  const forecastReady = hasForecastHistory(plan);
  const fundsLimit = plan.dailyFundsLimit ?? 0;
  const limit = dailyLimit > 0 ? Math.min(dailyLimit, fundsLimit) : fundsLimit;
  const safeLimit = settings.currency === 'JPY' ? Math.floor(limit / 100) * 100 : limit;
  if (plan.balance > 0 && forecastReady && plan.shortage) {
    const depletion = plan.balanceDepletion ? ` Funds may run out by ${formatCalendarDate(plan.balanceDepletion)}.` : '';
    add('shortage', 'Possible cash shortfall', `At your recorded pace of ${money(plan.averageDaily)} per day, you may be short ${money(plan.shortage)} by cycle end.${depletion}`, `Keep spending after today to ${money(safeLimit)} per day or less.`, true);
  } else if (plan.balance > 0 && forecastReady && plan.balanceDepletion) {
    add('shortage', 'Your funds may run out', `Your current balance may reach zero by ${formatCalendarDate(plan.balanceDepletion)}.`, `Keep spending after today below ${money(safeLimit)} per day to leave a buffer.`, true);
  }
  if (budget.remaining <= 0) {
    const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
    const cycleExpenses = expenses
      .filter((e) => e.spentAt >= plan.cycle.start && e.spentAt <= plan.cycle.end)
      .sort((a, b) => b.amountCentavos - a.amountCentavos)
      .slice(0, 3);
    const drivers = cycleExpenses.length > 0
      ? ` Top expenses: ${cycleExpenses.map((e) => `${e.note?.trim() || categoryMap.get(e.categoryId) || 'Expense'} (${money(e.amountCentavos)})`).join(', ')}.`
      : '';
    const pace = ` You spent ${money(plan.averageDaily)}/day vs your ${money(dailyLimit || budget.initialDaily)}/day budget.`;
    const shortageText = budget.remaining < 0
      ? `You’re at -${money(-budget.remaining)} (shortage hit on ${plan.budgetExhaustion ? formatCalendarDate(plan.budgetExhaustion) : 'today'}).`
      : `You hit ₱0.00 remaining on ${plan.budgetExhaustion ? formatCalendarDate(plan.budgetExhaustion) : 'today'}.`;
    add('budget-used', 'You used up your budget', `${shortageText}${pace}${drivers}`, 'Review what still needs to be paid before the next cycle.', true);
  } else if (forecastReady && plan.budgetExhaustion) {
    add('budget-forecast', 'Your budget may run out', `At your current pace, you may reach your budget limit by ${formatCalendarDate(plan.budgetExhaustion)}.`, `Aim for ${money(Math.min(budget.adjustedDaily ?? 0, safeLimit))} per day or less after today.`, true);
  }
  const difference = spentToday - todayLimit;
  if (difference > 0 && budget.remaining > 0) {
    add('overspending', 'You spent too much today', `You are ${money(difference)} over today’s ${money(todayLimit)} limit.`, budget.adjustedDaily === null ? 'Pause optional spending for the rest of today.' : `Reduce spending after today to ${money(Math.min(budget.adjustedDaily, safeLimit))} per day or less.`, true);
  }
  if (budget.utilization >= budgetWarningThreshold && budget.remaining > 0 && !advisories.some((item) => item.id === 'budget-forecast')) {
    add('near-budget', 'You are close to your budget limit', `${Math.min(99, Math.round(budget.utilization * 100))}% of your budget is used.`, 'Prioritize essential expenses for the rest of this cycle.', true);
  }
  if (difference < 0 && spentToday > 0 && budget.adjustedDaily !== null && advisories.length === 0) {
    const adjustment = dailyLimit > 0 ? '' : ` The unused budget raises the allowance after today to ${money(budget.adjustedDaily)} per day.`;
    add('allowance-adjustment', 'You’ve stayed below today’s allowance', `You’ve spent ${money(-difference)} less than planned today.${adjustment}`, `For today, keep any extra spending within ${money(affordableToday)}.`);
  }
  if (daysRemaining && !forecastReady) {
    const action = advisories.length === 0 && affordableToday > 0
      ? `Keep today’s remaining spending within ${money(affordableToday)}, and record expenses as they happen.`
      : 'Keep logging expenses on different days to build a clearer picture.';
    add('history', 'More spending history will improve your forecast', `This cycle has expenses recorded on ${plan.spendingDays} ${plan.spendingDays === 1 ? 'day' : 'days'}.`, action);
  }
  if (advisories.length === 0) {
    if (!spentToday) {
      add('allowance', 'You did not spend today', `You can spend up to ${money(affordableToday)} today.`, balance > 0 ? 'Record any expenses as they happen.' : 'Record available funds as earnings before planning new expenses.');
    } else {
      add('healthy', 'You are within your budget today', `Spent ${money(spentToday)} today. ${money(affordableToday)} left.`, 'Keep tracking expenses as they happen.');
    }
  }
  return advisories;
}
