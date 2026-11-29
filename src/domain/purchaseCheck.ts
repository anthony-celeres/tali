export function checkPurchase(amount: number, balance: number, allowance?: number) {
  const funds = Math.max(0, balance);
  const comfortableLimit = Math.min(funds, allowance ?? funds);
  if (amount > funds) return { result: 'funds' as const, difference: amount - funds, comfortableLimit };
  if (amount > comfortableLimit) return { result: 'allowance' as const, difference: amount - comfortableLimit, comfortableLimit };
  return { result: 'fits' as const, remaining: comfortableLimit - amount, comfortableLimit };
}
