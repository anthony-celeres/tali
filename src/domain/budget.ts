import type { BudgetConfig, BudgetLimits, BudgetStatus } from './types';

export const BUDGET_PERIODS = ['daily', 'weekly', 'monthly'] as const;

const ESTIMATE_DAYS = { daily: 1, weekly: 7, monthly: 30 };
const DASHBOARD_BUDGET_PRIORITY = ['monthly', 'weekly', 'daily'] as const;

export function getBudgetLimits(config: BudgetConfig): BudgetLimits {
  return config.budgetLimits ?? (config.budgetCentavos > 0 ? { [config.budgetPeriod]: config.budgetCentavos } : {});
}

export function getDashboardBudget(limits: BudgetLimits): Pick<BudgetConfig, 'budgetPeriod' | 'budgetCentavos'> {
  const budgetPeriod = DASHBOARD_BUDGET_PRIORITY.find((period) => (limits[period] ?? 0) > 0) ?? 'monthly';
  return { budgetPeriod, budgetCentavos: limits[budgetPeriod] ?? 0 };
}

export function estimateBudgetLimits(limits: BudgetLimits, increment: number) {
  const source = BUDGET_PERIODS.find((period) => (limits[period] ?? 0) > 0);
  if (!source) return null;
  const amount = limits[source] ?? 0;
  const estimates: BudgetLimits = {};
  for (const period of BUDGET_PERIODS) {
    if (limits[period] !== undefined) continue;
    const estimate = Math.round((amount / increment) * ESTIMATE_DAYS[period] / ESTIMATE_DAYS[source]) * increment;
    if (Number.isSafeInteger(estimate)) estimates[period] = estimate;
  }
  return Object.keys(estimates).length ? { source, amount, estimates } : null;
}

/**
 * Computes monthly budget utilization and remaining allowance.
 */
export function computeBudgetStatus(
  budgetCentavos: number,
  spentCentavos: number
): BudgetStatus {
  const safeBudget = Math.max(0, budgetCentavos);
  const safeSpent = Math.max(0, spentCentavos);
  const remainingCentavos = safeBudget - safeSpent;
  const utilizationRatio = safeBudget > 0 ? safeSpent / safeBudget : 0;

  return {
    budgetCentavos: safeBudget,
    spentCentavos: safeSpent,
    remainingCentavos,
    utilizationRatio,
    isOverBudget: safeBudget > 0 && safeSpent > safeBudget,
  };
}
