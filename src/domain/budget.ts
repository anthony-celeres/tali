import type { BudgetStatus } from './types';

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
