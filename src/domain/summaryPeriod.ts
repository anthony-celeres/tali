import { addDays, addMonths, civilDate, daysBetween, getBudgetCycle, getMonthlyCycle, getWeeklyCycle } from './calendar';
import { isLocalDateKey } from './summary';
import type { BudgetConfig } from './types';

export type SummaryPeriod = 'daily' | 'weekly' | 'monthly';

export function getSummaryRange(anchor: string, period: SummaryPeriod, monitoringStart?: string | null) {
  if (period === 'daily') return { start: anchor, end: anchor };
  if (period === 'weekly') {
    if (monitoringStart && isLocalDateKey(monitoringStart)) {
      const { start, end } = getWeeklyCycle(monitoringStart, anchor);
      return { start, end };
    }
    const start = addDays(anchor, -((civilDate(anchor).getUTCDay() + 6) % 7));
    return { start, end: addDays(start, 6) };
  }
  if (monitoringStart && isLocalDateKey(monitoringStart)) {
    const { start, end } = getMonthlyCycle(monitoringStart, anchor);
    return { start, end };
  }
  const start = `${anchor.slice(0, 7)}-01`;
  return { start, end: addDays(addMonths(start, 1), -1) };
}

export function shiftSummaryRange(anchor: string, period: SummaryPeriod, direction: number, monitoringStart?: string | null) {
  if (period === 'monthly' && monitoringStart && isLocalDateKey(monitoringStart)) {
    return getMonthlyCycle(monitoringStart, anchor, direction).start;
  }
  const { start } = getSummaryRange(anchor, period, monitoringStart);
  return period === 'monthly' ? addMonths(start, direction) : addDays(start, direction * (period === 'weekly' ? 7 : 1));
}

export function getBudgetForSummary(config: BudgetConfig, start: string, end: string, period?: SummaryPeriod) {
  if (!start || !end || end < start || config.budgetCentavos <= 0) return null;
  const monitoringStart = config.budgetStartDate;
  const coveredStart = monitoringStart && isLocalDateKey(monitoringStart) && monitoringStart > start ? monitoringStart : start;
  if (coveredStart > end) return null;
  if (period && config.budgetLimits) {
    const limit = config.budgetLimits[period] ?? 0;
    if (limit <= 0) return null;
    if (coveredStart === start) return { coveredStart, budgetCentavos: limit, prorated: false };
    const coveredDays = daysBetween(coveredStart, end) + 1;
    const rangeDays = daysBetween(start, end) + 1;
    return { coveredStart, budgetCentavos: Math.round(limit / rangeDays * coveredDays), prorated: true };
  }
  const firstCycle = getBudgetCycle(config, coveredStart);
  if (!firstCycle) return null;
  const prorated = start !== firstCycle.start || end !== firstCycle.end;
  if (config.budgetPeriod !== 'monthly') {
    const days = daysBetween(coveredStart, end) + 1;
    return { coveredStart, budgetCentavos: Math.round(config.budgetCentavos * days / firstCycle.length), prorated };
  }

  let amount = 0;
  let cursor = coveredStart;
  while (cursor <= end) {
    const cycle = getBudgetCycle(config, cursor);
    if (!cycle) return null;
    const overlapEnd = cycle.end < end ? cycle.end : end;
    amount += config.budgetCentavos * (daysBetween(cursor, overlapEnd) + 1) / cycle.length;
    cursor = addDays(overlapEnd, 1);
  }
  return { coveredStart, budgetCentavos: Math.round(amount), prorated };
}
