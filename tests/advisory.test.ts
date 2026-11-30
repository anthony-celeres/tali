import { describe, expect, it } from 'vitest';

import { buildAdvisories, hasForecastHistory } from '@/src/domain/advisory';
import { computeFinancialPlan } from '@/src/domain/financialPlan';
import type { AppSettings, Expense, IncomeEntry } from '@/src/domain/types';
import { computeTransactionTotals } from '@/src/domain/wallet';

const settings: AppSettings = {
  currency: 'PHP', budgetCentavos: 100000, budgetPeriod: 'weekly', budgetStartDate: '2026-11-28',
  reminderEnabled: false, reminderTime: '20:00',
};
const now = new Date(2026, 10, 29);
const timestamp = '2026-11-28T00:00:00.000Z';

function evaluate(amounts: { date: string; cents: number }[], earnings: number, config = settings, date = now) {
  const expenses: Expense[] = amounts.map(({ date: spentAt, cents: amountCentavos }, index) => ({
    id: String(index), amountCentavos, categoryId: 'food', note: '', spentAt, createdAt: timestamp, updatedAt: timestamp,
  }));
  const income: IncomeEntry[] = earnings ? [{
    id: 'pay', source: 'Pay', amountCentavos: earnings, receivedAt: '2026-11-28', createdAt: timestamp, updatedAt: timestamp,
  }] : [];
  const totals = computeTransactionTotals(expenses, income);
  const plan = computeFinancialPlan(expenses, config, totals.balance, date);
  return { totals, plan, messages: buildAdvisories(totals, plan, config) };
}

describe('Tali Insights', () => {
  it('checks today’s spending against the set daily limit', () => {
    const config = { ...settings, budgetLimits: { daily: 10000, weekly: 100000 } };
    const over = evaluate([{ date: '2026-11-29', cents: 12000 }], 150000, config);
    expect(over.messages.find((message) => message.id === 'overspending')?.message).toContain('₱20.00 over today’s ₱100.00 limit');
    const under = evaluate([{ date: '2026-11-29', cents: 8000 }], 150000, config);
    expect(under.messages[0].action).toContain('₱20.00');
    expect(under.messages[0].message).not.toContain('raises the allowance');
  });
  it('puts negative funds ahead of the exhausted budget and suppresses redundant shortage warnings', () => {
    const result = evaluate([{ date: '2026-11-28', cents: 60000 }, { date: '2026-11-29', cents: 60000 }], 100000);
    expect(result.totals.balance).toBe(-20000);
    expect(result.messages.map((message) => message.id)).toEqual(['balance', 'budget-used']);
    expect(result.messages[0].message).toContain('₱200.00');
  });

  it('puts a predicted cash shortage ahead of predicted budget exhaustion and daily overspending', () => {
    const result = evaluate([{ date: '2026-11-28', cents: 15000 }, { date: '2026-11-29', cents: 16000 }], 60000);
    expect(result.messages.map((message) => message.id)).toEqual(['shortage', 'budget-forecast', 'overspending']);
    expect(result.plan?.balanceDepletion).toBe('2026-12-01');
    expect(result.plan?.budgetExhaustion).toBe('2026-12-04');
    expect(result.messages[0].message).toContain('₱485.00');
  });

  it('waits for distinct spending days, reacts to edits and recalculates at a custom cycle rollover', () => {
    const spending = [{ date: '2026-11-29', cents: 3000 }, { date: '2026-11-29', cents: 2000 }];
    const initial = evaluate(spending, 150000);
    expect(hasForecastHistory(initial.plan)).toBe(false);
    expect(initial.messages.map((message) => message.id)).toEqual(['allowance-adjustment', 'history']);
    const edited = evaluate([{ ...spending[0], cents: 50000 }], 150000);
    expect(edited.messages[0].id).toBe('overspending');
    expect(evaluate(spending, 150000, settings, new Date(2026, 11, 5)).plan?.cycleSpent).toBe(0);
  });

  it('handles empty, unconfigured and future-start budgets without treating them as a shortage', () => {
    expect(evaluate([], 0, { ...settings, budgetCentavos: 0 }).messages.map((message) => message.id)).toEqual(['setup']);
    expect(evaluate([], 0, { ...settings, budgetStartDate: '2026-12-15' }).messages[0].title).toBe('Your budget cycle is scheduled');
  });
});
