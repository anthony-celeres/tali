import { describe, expect, it } from 'vitest';
import { checkPurchase, getPurchaseAllowance, projectPurchase } from '@/src/domain/purchaseCheck';

it('uses the remaining set daily budget when a limit is configured', () => {
  expect(getPurchaseAllowance(17509, 8000, 10000)).toEqual({ amount: 2000, dailyRemaining: 2000 });
  expect(checkPurchase(3000, 50000, getPurchaseAllowance(17509, 8000, 10000).amount).result).toBe('allowance');
  expect(getPurchaseAllowance(17509, 0, 20000)).toEqual({ amount: 20000, dailyRemaining: 20000 });
  expect(getPurchaseAllowance(17509, 11000, 10000)).toEqual({ amount: 0, dailyRemaining: 0 });
  expect(getPurchaseAllowance(17509, 8000, 0)).toEqual({ amount: 17509, dailyRemaining: null });
});

it('projects the adjusted daily budget and the first day the repeated purchase will not fit', () => {
  expect(projectPurchase(3000, 9000, 15000, 4, '2026-12-05', 0)).toEqual({ adjustedDailyBudget: 1200, dailyPace: 3000, shortfall: { date: '2026-12-04', cause: 'cash', isToday: false } });
  expect(projectPurchase(3000, 15000, 2000, 4, '2026-12-05', 0)).toEqual({ adjustedDailyBudget: 0, dailyPace: 3000, shortfall: { date: '2026-12-01', cause: 'budget', isToday: true } });
  expect(projectPurchase(3000, 15000, 15000, 4, '2026-12-05', 0)).toEqual({ adjustedDailyBudget: 2400, dailyPace: 3000, shortfall: null });
  expect(projectPurchase(5000, 25000, 30000, 4, '2026-12-05', 21300)).toEqual({ adjustedDailyBudget: 4000, dailyPace: 26300, shortfall: { date: '2026-12-02', cause: 'both', isToday: false } });
  expect(projectPurchase(3000, 15000, 9000, 4, '2026-12-05', 0).shortfall).toEqual({ date: '2026-12-04', cause: 'budget', isToday: false });
});

describe('Tali purchase check', () => {
  it('prioritizes actual funds when the purchase exceeds both limits', () => {
    expect(checkPurchase(3500, 3000, 2000)).toEqual({ result: 'funds', difference: 500, comfortableLimit: 2000 });
    expect(checkPurchase(100, -500).result).toBe('funds');
  });

  it('explains when funds are available but the purchase exceeds today’s allowance', () => {
    expect(checkPurchase(2500, 4000, 2000)).toEqual({ result: 'allowance', difference: 500, comfortableLimit: 2000 });
    expect(checkPurchase(1500, 4000, 2000)).toEqual({ result: 'fits', remaining: 500, comfortableLimit: 2000 });
  });

  it('uses available funds when no budget is configured', () => {
    expect(checkPurchase(1000, 3000)).toEqual({ result: 'fits', remaining: 2000, comfortableLimit: 3000 });
  });
});
