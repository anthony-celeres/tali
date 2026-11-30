import { describe, expect, it } from 'vitest';

import { computeBudgetStatus } from '@/src/domain/budget';
import { groupLedgerEntries } from '@/src/domain/ledger';
import { getBudgetCycle } from '@/src/domain/calendar';
import { computeFinancialPlan } from '@/src/domain/financialPlan';
import { formatCentavos, parseAmountToCentavos } from '@/src/domain/money';
import {
  computeCategoryBreakdown,
  filterExpensesByMonth,
  groupExpensesByDate,
  sumExpensesCentavos,
} from '@/src/domain/summary';
import type { BudgetConfig, Category, Expense, IncomeEntry } from '@/src/domain/types';
import { computeBalanceCentavos, createWalletBalance, getWalletTotals, parseWalletAmount } from '@/src/domain/wallet';

const sampleCategories: Category[] = [
  {
    id: 'cat-food',
    name: 'Food',
    icon: 'utensils',
    color: '#F97316',
    sortOrder: 1,
    isArchived: false,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
  },
  {
    id: 'cat-transport',
    name: 'Transport',
    icon: 'car',
    color: '#3B82F6',
    sortOrder: 2,
    isArchived: false,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
  },
];

const sampleExpenses: Expense[] = [
  {
    id: '1',
    amountCentavos: 15050,
    categoryId: 'cat-food',
    note: 'Lunch',
    spentAt: '2026-11-27',
    createdAt: '2026-11-27T12:00:00Z',
    updatedAt: '2026-11-27T12:00:00Z',
  },
  {
    id: '2',
    amountCentavos: 5000,
    categoryId: 'cat-transport',
    note: 'Fare',
    spentAt: '2026-11-27',
    createdAt: '2026-11-27T09:00:00Z',
    updatedAt: '2026-11-27T09:00:00Z',
  },
  {
    id: '3',
    amountCentavos: 30000,
    categoryId: 'cat-food',
    note: 'Dinner',
    spentAt: '2026-10-15',
    createdAt: '2026-10-15T19:00:00Z',
    updatedAt: '2026-10-15T19:00:00Z',
  },
];

describe('financial planning', () => {
  const config = (budgetCentavos: number, budgetPeriod: BudgetConfig['budgetPeriod'] = 'monthly', budgetStartDate: string | null = null): BudgetConfig => ({ budgetCentavos, budgetPeriod, budgetStartDate });
  const expense = { ...sampleExpenses[0], spentAt: '2026-11-01', amountCentavos: 60000 };

  it('spreads available money and remaining budget across the cycle including today', () => {
    const weekly = config(70000, 'weekly', '2026-11-01');
    const start = new Date(2026, 10, 1);
    expect(computeFinancialPlan([], weekly, 35000, start)?.dynamicDailyBudget).toBe(5000);
    expect(computeFinancialPlan([expense], weekly, 35000, start)?.dynamicDailyBudget).toBe(1428);
    expect(computeFinancialPlan([], weekly, -1000, start)?.dynamicDailyBudget).toBe(0);
    expect(computeFinancialPlan([], weekly, 35000, new Date(2026, 10, 7))?.dynamicDailyBudget).toBe(35000);
  });

  it('redistributes after overspending and underspending without adding funds to the budget', () => {
    const now = new Date(2026, 10, 1);
    const over = computeFinancialPlan([expense], config(900000), 200000, now);
    expect(over?.budget?.initialDaily).toBe(30000);
    expect(over?.daysRemaining).toBe(29);
    expect(over?.budget?.adjustedDaily).toBeCloseTo(840000 / 29);
    expect(over?.dailyRemaining).toBe(0);
    expect(over?.budgetExhaustion).toBe('2026-11-15');
    expect(over?.balanceDepletion).toBe('2026-11-05');
    expect(over?.shortage).toBe(1540000);
    const under = computeFinancialPlan([{ ...expense, amountCentavos: 10000 }], config(900000), 500000, now);
    expect(under?.dailyRemaining).toBe(20000);
    expect(under?.budget?.adjustedDaily).toBeGreaterThan(30000);
  });

  it('handles leap years, transitions, absent history and negative funds', () => {
    const leap = computeFinancialPlan([], config(290000), -500, new Date(2028, 1, 29));
    expect(leap?.cycle.length).toBe(29);
    expect(leap?.budget?.adjustedDaily).toBeNull();
    expect(leap?.shortage).toBe(500);
    const next = computeFinancialPlan([expense], config(900000), 0, new Date(2026, 11, 1));
    expect(next?.cycle.length).toBe(31);
    expect(next?.cycleSpent).toBe(0);
    expect(next?.forecast).toBeNull();
    expect(next?.dailyFundsLimit).toBe(0);
    expect(computeFinancialPlan([], config(0), 0, new Date(2026, 11, 1))).toBeNull();
  });

  it('does not double-count recorded future expenses in the forecast', () => {
    const future = { ...expense, id: 'future', spentAt: '2026-11-14' };
    const plan = computeFinancialPlan([expense, future], config(900000), 200000, new Date(2026, 10, 10));
    expect(plan?.cycleSpent).toBe(120000);
    expect(plan?.forecast?.projectedExpenses).toBe(180000);
    expect(plan?.forecast?.projectedBalance).toBe(140000);
  });

  it('anchors daily and weekly cycles to the monitoring date and resets utilization on rollover', () => {
    const anchor = '2026-11-28';
    const weekly = config(70000, 'weekly', anchor);
    const daily = config(10000, 'daily', anchor);
    expect(getBudgetCycle(weekly, '2026-11-27')).toBeNull();
    expect(getBudgetCycle(weekly, '2026-12-04')).toEqual({ start: anchor, end: '2026-12-04', length: 7 });
    expect(getBudgetCycle(weekly, '2026-12-05')).toEqual({ start: '2026-12-05', end: '2026-12-11', length: 7 });
    const spending = [{ ...expense, spentAt: anchor }];
    expect(computeFinancialPlan(spending, daily, 10000, new Date(2026, 10, 28))?.budget.adjustedDaily).toBeNull();
    expect(computeFinancialPlan(spending, weekly, 5000, new Date(2026, 10, 28))?.budget.adjustedDaily).toBeCloseTo(10000 / 6);
    const next = computeFinancialPlan(spending, weekly, 5000, new Date(2026, 11, 5));
    expect(next?.cycleSpent).toBe(0);
    expect(next?.affordableToday).toBe(5000);
  });

  it('clamps short monthly anchors without drifting and handles leap years and year transitions', () => {
    const endOfMonth = config(900000, 'monthly', '2027-12-31');
    expect(getBudgetCycle(endOfMonth, '2028-01-30')).toEqual({ start: '2027-12-31', end: '2028-01-30', length: 31 });
    expect(getBudgetCycle(endOfMonth, '2028-02-29')).toEqual({ start: '2028-02-29', end: '2028-03-30', length: 31 });
    expect(getBudgetCycle(endOfMonth, '2028-03-31')?.start).toBe('2028-03-31');
    expect(getBudgetCycle(config(900000, 'monthly', '2026-11-28'), '2026-12-28')?.end).toBe('2027-01-27');
    expect(getBudgetCycle(config(900000, 'monthly', '2027-01-30'), '2027-02-28')?.end).toBe('2027-03-29');
    expect(getBudgetCycle(config(900000, 'monthly', '2027-01-29'), '2027-02-28')?.end).toBe('2027-03-28');
  });

  it('changes the reconciled balance by the delta when historical records are edited or deleted', () => {
    const entry: IncomeEntry = { id: 'pay', amountCentavos: 100000, source: 'Pay', receivedAt: expense.spentAt, createdAt: expense.createdAt, updatedAt: expense.updatedAt };
    const wallet = createWalletBalance(50000, [expense], [entry]);
    expect(getWalletTotals(wallet, [expense], [entry]).remaining).toBe(50000);
    expect(getWalletTotals(wallet, [{ ...expense, amountCentavos: 65000 }], [entry]).remaining).toBe(45000);
    expect(getWalletTotals(wallet, [], [entry]).remaining).toBe(110000);
    expect(getWalletTotals(wallet, [expense], []).remaining).toBe(-50000);
    expect(getWalletTotals(null, [expense], [entry]).remaining).toBe(40000);
  });
});

describe('money helpers', () => {
  it('parses decimal strings into integer centavos', () => {
    expect(parseAmountToCentavos('125.50')).toBe(12550);
    expect(parseAmountToCentavos('₱1,200.75')).toBe(120075);
    expect(parseAmountToCentavos('-10')).toBe(1000); // stripped non-numeric
    expect(parseAmountToCentavos(-10)).toBe(0);
    expect(parseAmountToCentavos('abc')).toBe(0);
  });

  it('formats centavos with currency symbol', () => {
    expect(formatCentavos(12550, 'PHP')).toBe('₱125.50');
    expect(formatCentavos(150000, 'USD')).toBe('$1,500.00');
    expect(formatCentavos(150000, 'PHP', { compact: true })).toBe('₱1.5k');
  });
});

describe('wallet balance', () => {
  it('accepts zero and grouped decimal amounts without silently changing input', () => {
    expect(parseWalletAmount('0')).toBe(0);
    expect(parseWalletAmount('10,000.07')).toBe(1000007);
    expect(parseWalletAmount('-10')).toBeNull();
    expect(parseWalletAmount('1.2.3')).toBeNull();
    expect(parseWalletAmount('10.50', 0)).toBeNull();
    expect(parseWalletAmount('999999999999999.99')).toBeNull();
  });

  it('uses the logging cutoff and leaves sample expenses out of the balance', () => {
    const wallet = { amountCentavos: 10000, setAt: '2026-11-27T09:00:00.000Z' };
    const sample = { ...sampleExpenses[0], id: 'exp-sample-1' };

    expect(getWalletTotals(wallet, [...sampleExpenses, sample])).toEqual({
      spent: 15050,
      earned: 0,
      remaining: -5050,
    });
    expect(getWalletTotals(wallet, sampleExpenses.slice(1))).toEqual({ spent: 0, earned: 0, remaining: 10000 });
  });

  it('adds newly logged income to the wallet and groups entries by their transaction dates', () => {
    const entry: IncomeEntry = {
      id: 'pay',
      amountCentavos: 25000,
      source: 'Pay',
      receivedAt: '2026-11-26',
      createdAt: '2026-11-27T12:15:00.000Z',
      updatedAt: '2026-11-27T12:15:00.000Z',
    };
    const wallet = { amountCentavos: 10000, setAt: '2026-11-27T09:00:00.000Z' };
    const priorIncome = { ...entry, id: 'old-pay', createdAt: wallet.setAt };
    expect(getWalletTotals(wallet, sampleExpenses, [entry, priorIncome])).toEqual({
      spent: 15050,
      earned: 25000,
      remaining: 19950,
    });
    expect(getWalletTotals({ ...wallet, setAt: entry.createdAt }, sampleExpenses, [entry]).remaining).toBe(10000);
    expect(computeBalanceCentavos(sampleExpenses, [entry])).toBe(-25050);
    expect(groupLedgerEntries(sampleExpenses, [entry]).map(({ date, rows }) => [date, rows.map(({ kind }) => kind)])).toEqual([
      ['2026-11-27', ['expense', 'expense']],
      ['2026-11-26', ['income']],
      ['2026-10-15', ['expense']],
    ]);
  });
});

describe('summary & budget calculations', () => {
  it('filters expenses by month and sums totals', () => {
    const nov = filterExpensesByMonth(sampleExpenses, '2026-11');
    expect(nov).toHaveLength(2);
    expect(sumExpensesCentavos(nov)).toBe(20050);
  });

  it('computes category breakdown sorted by spend descending', () => {
    const nov = filterExpensesByMonth(sampleExpenses, '2026-11');
    const breakdown = computeCategoryBreakdown(nov, sampleCategories);
    expect(breakdown).toHaveLength(2);
    expect(breakdown[0].categoryName).toBe('Food');
    expect(breakdown[0].totalCentavos).toBe(15050);
    expect(breakdown[1].categoryName).toBe('Transport');
  });

  it('groups expenses by date descending', () => {
    const groups = groupExpensesByDate(sampleExpenses);
    expect(groups).toHaveLength(2);
    expect(groups[0].dateKey).toBe('2026-11-27');
    expect(groups[0].totalCentavos).toBe(20050);
  });

  it('computes budget status', () => {
    const ok = computeBudgetStatus(100000, 40000);
    expect(ok.remainingCentavos).toBe(60000);
    expect(ok.isOverBudget).toBe(false);

    const over = computeBudgetStatus(100000, 120000);
    expect(over?.remainingCentavos).toBe(-20000);
    expect(over?.isOverBudget).toBe(true);
  });
});
