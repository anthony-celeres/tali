import { expect, it } from 'vitest';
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
