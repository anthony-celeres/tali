import { afterEach, expect, it, vi } from 'vitest';

import { repository } from '@/src/db/client.web';

afterEach(() => vi.unstubAllGlobals());

it('removes both transaction types and balance while retaining archived categories and preferences', async () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('window', { localStorage: {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  } });
  storage.set('kwarta_offline_db_v1', JSON.stringify({
    settings: { currency: 'PHP', monthlyBudgetCentavos: 125000 },
    categories: [{ id: 'food', name: 'Food', icon: 'utensils', color: '#595959', sortOrder: 0, isArchived: false }],
    expenses: [],
  }));
  const initial = await repository.init();
  expect(initial.settings).toMatchObject({ budgetCentavos: 125000, budgetPeriod: 'monthly', budgetStartDate: null });
  const category = initial.categories[0];
  const timestamp = '2026-11-01T00:00:00.000Z';
  const entry = { amountCentavos: 5000, createdAt: timestamp, updatedAt: timestamp };
  await repository.addExpense({ ...entry, id: 'expense', categoryId: category.id, spentAt: '2026-11-01', note: '' });
  await repository.saveIncome({ ...entry, id: 'earning', receivedAt: '2026-11-01', source: 'Pay' });
  await repository.toggleArchiveCategory(category.id, true);
  const beforeReset = await repository.init();
  expect(beforeReset.categories.find((item) => item.id === category.id)?.isArchived).toBe(true);
  expect(beforeReset.expenses[0].categoryId).toBe(category.id);
  const budgetLimits = { daily: 150000, weekly: 900000, monthly: 3000000 };
  await repository.updateSettings({ ...initial.settings, currency: 'USD', budgetCentavos: 900000, budgetPeriod: 'weekly', budgetStartDate: '2026-11-01', budgetLimits, reminderEnabled: true });
  expect(JSON.parse(storage.get('kwarta_offline_db_v1') ?? '{}').settings.budgetLimits).toEqual(budgetLimits);
  await repository.saveWallet({ amountCentavos: 50000, setAt: '' });

  await repository.resetFinancialData();

  const state = await repository.init();
  expect(state).toMatchObject({ expenses: [], income: [], wallet: null, settings: { currency: 'USD', budgetCentavos: 0, reminderEnabled: true } });
  expect(state.settings).toMatchObject({ budgetPeriod: 'monthly', budgetStartDate: null, budgetLimits: null });
  expect(state.categories).toHaveLength(initial.categories.length);
  expect(state.categories.find((item) => item.id === category.id)?.isArchived).toBe(true);
  const persisted = JSON.parse(storage.get('kwarta_offline_db_v1') ?? '{}');
  expect(persisted).toMatchObject({ expenses: [], income: [], settings: state.settings });
  expect(persisted).not.toHaveProperty('wallet');
});
