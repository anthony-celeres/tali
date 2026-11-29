import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import { buildAdvisories } from '@/src/domain/advisory';
import { computeFinancialPlan } from '@/src/domain/financialPlan';
import { toLocalDateKey } from '@/src/domain/summary';
import { computeTransactionTotals, isSampleExpense } from '@/src/domain/wallet';
import { useKwartaStore } from './useKwartaStore';

export function useFinancialOverview() {
  const expenses = useKwartaStore((state) => state.expenses);
  const income = useKwartaStore((state) => state.income);
  const categories = useKwartaStore((state) => state.categories);
  const settings = useKwartaStore((state) => state.settings);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      clearTimeout(timer);
      const current = new Date();
      setNow((previous) => toLocalDateKey(previous) === toLocalDateKey(current) ? previous : current);
      const midnight = new Date(current.getFullYear(), current.getMonth(), current.getDate() + 1);
      timer = setTimeout(tick, midnight.getTime() - current.getTime() + 50);
    };
    tick();
    const subscription = AppState.addEventListener('change', (status) => { if (status === 'active') tick(); });
    return () => { clearTimeout(timer); subscription.remove(); };
  }, []);

  return useMemo(() => {
    const totals = computeTransactionTotals(expenses, income);
    const today = toLocalDateKey(now);
    const futureEarnings = income.reduce((sum, entry) => entry.receivedAt > today ? sum + entry.amountCentavos : sum, 0);
    const availableBalance = totals.balance - futureEarnings;
    const plan = computeFinancialPlan(expenses, settings, availableBalance, now);
    const includesSamples = expenses.some(isSampleExpense) || income.some((entry) => entry.id.startsWith('inc-sample-'));
    return { now, totals, plan, settings, includesSamples, availableBalance, advisories: buildAdvisories(totals, plan, settings, expenses, categories) };
  }, [expenses, income, categories, now, settings]);
}
