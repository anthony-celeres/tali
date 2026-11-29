import { describe, expect, it } from 'vitest';
import { checkPurchase } from '@/src/domain/purchaseCheck';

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
