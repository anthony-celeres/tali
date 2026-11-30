import { describe, expect, it } from 'vitest';

import type { Category, Expense, IncomeEntry } from '@/src/domain/types';
import { buildTransactionsCsv } from '@/src/services/exportService';
import { parseTransactionsCsv } from '@/src/services/importService';

const sampleCategories: Category[] = [
  {
    id: 'cat-food',
    name: 'Food & Dining',
    icon: 'utensils',
    color: '#292929',
    sortOrder: 0,
    isArchived: false,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
  },
];

describe('parseTransactionsCsv', () => {
  it('round-trips exported CSV rows including quoted notes', () => {
    const expenses: Expense[] = [
      {
        id: 'exp-1',
        amountCentavos: 12550,
        categoryId: 'cat-food',
        note: 'Lunch, "special" coffee',
        spentAt: '2026-11-10',
        createdAt: '2026-11-10T12:00:00Z',
        updatedAt: '2026-11-10T12:00:00Z',
      },
    ];
    const income: IncomeEntry[] = [
      {
        id: 'inc-1',
        amountCentavos: 500000,
        source: 'Salary',
        receivedAt: '2026-11-15',
        createdAt: '2026-11-15T09:00:00Z',
        updatedAt: '2026-11-15T09:00:00Z',
      },
    ];

    const csv = buildTransactionsCsv(expenses, income, sampleCategories, 'PHP');
    const parsed = parseTransactionsCsv(csv, sampleCategories, [], [], 'PHP');

    expect(parsed.skipped).toBe(0);
    expect(parsed.newCategories).toEqual([]);
    expect(parsed.expenses).toHaveLength(1);
    expect(parsed.expenses[0]).toMatchObject({
      id: 'exp-1',
      amountCentavos: 12550,
      categoryName: 'Food & Dining',
      note: 'Lunch, "special" coffee',
      spentAt: '2026-11-10',
    });
    expect(parsed.income).toHaveLength(1);
    expect(parsed.income[0]).toMatchObject({
      id: 'inc-1',
      amountCentavos: 500000,
      source: 'Salary',
      receivedAt: '2026-11-15',
    });
  });

  it('skips duplicate IDs and invalid rows while queueing missing categories', () => {
    const csv = [
      'Date,Type,Category / Source,Amount,Currency,Note,ID',
      '2026-11-10,Expense,Food & Dining,50.00,PHP,Existing,exp-existing',
      '2026-11-11,Expense,Hobbies,200.00,PHP,New cat,exp-new',
      'bad-date,Expense,Food & Dining,10.00,PHP,Bad,',
      '2026-11-12,Earning,Bonus,1000.00,PHP,,inc-new',
    ].join('\n');

    const existingExpenses: Expense[] = [
      {
        id: 'exp-existing',
        amountCentavos: 5000,
        categoryId: 'cat-food',
        note: 'Existing',
        spentAt: '2026-11-10',
        createdAt: '2026-11-10T00:00:00Z',
        updatedAt: '2026-11-10T00:00:00Z',
      },
    ];

    const parsed = parseTransactionsCsv(csv, sampleCategories, existingExpenses, [], 'PHP');

    expect(parsed.skipped).toBe(2);
    expect(parsed.newCategories).toEqual([{ name: 'Hobbies' }]);
    expect(parsed.expenses).toHaveLength(1);
    expect(parsed.expenses[0].id).toBe('exp-new');
    expect(parsed.income).toHaveLength(1);
    expect(parsed.income[0].id).toBe('inc-new');
  });

  it('throws on missing required columns', () => {
    expect(() => parseTransactionsCsv('Foo,Bar\n1,2', sampleCategories, [], [])).toThrow(
      'CSV must include Date, Type, and Amount columns.',
    );
  });
});
