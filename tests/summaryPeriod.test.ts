import { expect, it } from 'vitest';
import { estimateBudgetLimits, getBudgetLimits, getDashboardBudget } from '@/src/domain/budget';
import { getBudgetForSummary, getSummaryRange, shiftSummaryRange } from '@/src/domain/summaryPeriod';

it('uses local calendar-day, Monday-start week, and full calendar-month boundaries', () => {
  expect(getSummaryRange('2028-02-29', 'daily')).toEqual({ start: '2028-02-29', end: '2028-02-29' });
  expect(getSummaryRange('2028-02-29', 'monthly')).toEqual({ start: '2028-02-01', end: '2028-02-29' });
  expect(getSummaryRange('2027-01-01', 'weekly')).toEqual({ start: '2026-12-28', end: '2027-01-03' });
});

it('moves by a full calendar period without drifting after short months', () => {
  expect(shiftSummaryRange('2027-01-31', 'monthly', 1)).toBe('2027-02-01');
  expect(shiftSummaryRange('2027-01-01', 'weekly', 1)).toBe('2027-01-04');
  expect(shiftSummaryRange('2027-01-01', 'daily', -1)).toBe('2026-12-31');
});

it('aligns monthly summaries and navigation to the monitoring start', () => {
  const monitoringStart = '2026-11-15';
  const budget = { budgetCentavos: 90000, budgetPeriod: 'monthly', budgetStartDate: monitoringStart, budgetLimits: { monthly: 90000 } } as const;
  const range = getSummaryRange('2026-12-01', 'monthly', monitoringStart);
  expect(range).toEqual({ start: '2026-11-15', end: '2026-12-14' });
  expect(getBudgetForSummary(budget, range.start, range.end, 'monthly')).toEqual({ coveredStart: monitoringStart, budgetCentavos: 90000, prorated: false });
  expect(getSummaryRange('2026-12-15', 'monthly', monitoringStart)).toEqual({ start: '2026-12-15', end: '2027-01-14' });
  expect(getSummaryRange('2026-11-14', 'monthly', monitoringStart).end).toBe('2026-11-14');
  expect(getSummaryRange('2027-03-01', 'monthly', '2027-01-31')).toEqual({ start: '2027-02-28', end: '2027-03-30' });
  expect(shiftSummaryRange('2027-02-28', 'monthly', 1, '2027-01-31')).toBe('2027-03-31');
  expect(shiftSummaryRange('2027-02-28', 'monthly', -1, '2027-01-31')).toBe('2027-01-31');
});

it('prorates the configured budget across differently sized monthly cycles', () => {
  const budget = { budgetCentavos: 1200000, budgetPeriod: 'monthly', budgetStartDate: '2026-11-01' } as const;
  expect(getBudgetForSummary(budget, '2026-11-28', '2026-11-28')?.budgetCentavos).toBe(40000);
  expect(getBudgetForSummary(budget, '2026-11-30', '2026-12-06')?.budgetCentavos).toBe(Math.round(1200000 / 30 + 1200000 * 6 / 31));
  expect(getBudgetForSummary(budget, '2026-11-01', '2026-11-30')?.prorated).toBe(false);
});

it('uses only dates on or after the monitoring start', () => {
  const budget = { budgetCentavos: 70000, budgetPeriod: 'weekly', budgetStartDate: '2026-11-28' } as const;
  expect(getBudgetForSummary(budget, '2026-11-23', '2026-11-27')).toBeNull();
  expect(getBudgetForSummary(budget, '2026-11-23', '2026-11-29')).toEqual({ coveredStart: '2026-11-28', budgetCentavos: 20000, prorated: true });
});

it('aligns weekly summaries and navigation to the monitoring start', () => {
  const start = '2026-11-28';
  const budget = { budgetCentavos: 70000, budgetPeriod: 'weekly', budgetStartDate: start, budgetLimits: { weekly: 70000 } } as const;
  const range = getSummaryRange('2026-12-01', 'weekly', start);
  expect(range).toEqual({ start, end: '2026-12-04' });
  expect(getBudgetForSummary(budget, range.start, range.end, 'weekly')).toEqual({ coveredStart: start, budgetCentavos: 70000, prorated: false });
  expect(shiftSummaryRange('2026-12-01', 'weekly', 1, start)).toBe('2026-12-05');
  expect(shiftSummaryRange('2026-12-01', 'weekly', -1, start)).toBe('2026-11-21');
});

it('estimates from each source period and rounds to the currency increment', () => {
  expect(estimateBudgetLimits({ weekly: 10000 }, 1)?.estimates).toEqual({ daily: 1429, monthly: 42857 });
  expect(estimateBudgetLimits({ monthly: 10000 }, 100)?.estimates).toEqual({ daily: 300, weekly: 2300 });
  expect(getBudgetLimits({ budgetCentavos: 10000, budgetPeriod: 'weekly', budgetStartDate: null })).toEqual({ weekly: 10000 });
});

it('suggests only blank budget limits', () => {
  expect(estimateBudgetLimits({ weekly: 70000, monthly: 250000 }, 1)?.estimates).toEqual({ daily: 10000 });
  expect(estimateBudgetLimits({ daily: 10000, monthly: 250000 }, 1)?.estimates).toEqual({ weekly: 70000 });
  expect(estimateBudgetLimits({ daily: 10000, weekly: 60000 }, 1)?.estimates).toEqual({ monthly: 300000 });
  expect(estimateBudgetLimits({ daily: 10000, weekly: 0, monthly: 250000 }, 1)).toBeNull();
  expect(estimateBudgetLimits({}, 1)).toBeNull();
  expect(estimateBudgetLimits({ daily: 10000 }, 1)?.estimates).toEqual({ weekly: 70000, monthly: 300000 });
});

it('uses the longest configured budget on Home', () => {
  expect(getDashboardBudget({ daily: 100, weekly: 700, monthly: 3000 })).toEqual({ budgetPeriod: 'monthly', budgetCentavos: 3000 });
  expect(getDashboardBudget({ daily: 100, weekly: 700, monthly: 0 })).toEqual({ budgetPeriod: 'weekly', budgetCentavos: 700 });
  expect(getDashboardBudget({ daily: 100 })).toEqual({ budgetPeriod: 'daily', budgetCentavos: 100 });
  expect(getDashboardBudget({})).toEqual({ budgetPeriod: 'monthly', budgetCentavos: 0 });
});

it('uses each saved limit for its calendar period and respects deliberately empty periods', () => {
  const budget = {
    budgetCentavos: 90000,
    budgetPeriod: 'monthly',
    budgetStartDate: '2026-11-15',
    budgetLimits: { weekly: 14000, monthly: 90000 },
  } as const;
  expect(getBudgetForSummary(budget, '2026-12-01', '2026-12-31', 'monthly')?.budgetCentavos).toBe(90000);
  expect(getBudgetForSummary(budget, '2026-11-09', '2026-11-15', 'weekly')).toEqual({ coveredStart: '2026-11-15', budgetCentavos: 2000, prorated: true });
  expect(getBudgetForSummary(budget, '2026-11-16', '2026-11-22', 'weekly')).toEqual({ coveredStart: '2026-11-16', budgetCentavos: 14000, prorated: false });
  expect(getBudgetForSummary(budget, '2026-11-16', '2026-11-16', 'daily')).toBeNull();
});
