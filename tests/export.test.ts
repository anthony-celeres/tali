import { describe, expect, it } from 'vitest';

import type { Category, Expense, IncomeEntry } from '@/src/domain/types';
import { buildTransactionsCsv } from '@/src/services/exportService';

describe('buildTransactionsCsv', () => {
  it('exports both earnings and expenses sorted newest first', () => {
    const categories: Category[] = [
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
    const expenses: Expense[] = [
      {
        id: 'exp-1',
        amountCentavos: 12550,
        categoryId: 'cat-food',
        note: 'Lunch, coffee',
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

    const csv = buildTransactionsCsv(expenses, income, categories, 'PHP');
    const lines = csv.split('\n');

    expect(lines).toEqual([
      'Date,Type,Category / Source,Amount,Currency,Note,ID',
      '2026-11-15,Earning,Salary,5000.00,PHP,,inc-1',
      '2026-11-10,Expense,Food & Dining,125.50,PHP,"Lunch, coffee",exp-1',
    ]);
  });
});
