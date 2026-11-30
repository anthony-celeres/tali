import { toLocalDateKey } from '@/src/domain/summary';
import type { AppSettings, BudgetConfig, Category, Expense, IncomeEntry } from '@/src/domain/types';

export const DEFAULT_SETTINGS: AppSettings = {
  currency: 'PHP',
  themeMode: 'system',
  budgetCentavos: 0,
  budgetPeriod: 'monthly',
  budgetStartDate: null,
  reminderEnabled: false,
  reminderTime: '20:00',
};

export function createDefaultCategories(nowIso: string = new Date().toISOString()): Category[] {
  return [
    {
      id: 'cat-food',
      name: 'Food & Dining',
      icon: 'utensils',
      color: '#F97316',
      sortOrder: 1,
      isArchived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'cat-transport',
      name: 'Transport',
      icon: 'car',
      color: '#3B82F6',
      sortOrder: 2,
      isArchived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'cat-groceries',
      name: 'Groceries',
      icon: 'shopping-basket',
      color: '#10B981',
      sortOrder: 3,
      isArchived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'cat-bills',
      name: 'Bills & Utilities',
      icon: 'zap',
      color: '#EAB308',
      sortOrder: 4,
      isArchived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'cat-coffee',
      name: 'Coffee & Snacks',
      icon: 'coffee',
      color: '#8B5CF6',
      sortOrder: 5,
      isArchived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'cat-shopping',
      name: 'Shopping',
      icon: 'shopping-bag',
      color: '#EC4899',
      sortOrder: 6,
      isArchived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'cat-health',
      name: 'Health',
      icon: 'heart-pulse',
      color: '#EF4444',
      sortOrder: 7,
      isArchived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'cat-personal',
      name: 'Personal',
      icon: 'user',
      color: '#06B6D4',
      sortOrder: 8,
      isArchived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

function daysAgoKey(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return toLocalDateKey(d);
}

/**
 * Generates sample expenses for the current month so users can immediately visualize summaries and charts.
 */
export function createSampleExpenses(nowIso: string = new Date().toISOString()): Expense[] {
  return [
    {
      id: 'exp-sample-1',
      amountCentavos: 18500,
      categoryId: 'cat-food',
      note: 'Lunch bowl & iced tea',
      spentAt: daysAgoKey(0),
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'exp-sample-2',
      amountCentavos: 14500,
      categoryId: 'cat-coffee',
      note: 'Iced Americano',
      spentAt: daysAgoKey(0),
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'exp-sample-3',
      amountCentavos: 6500,
      categoryId: 'cat-transport',
      note: 'Jeepney & tricycle fare',
      spentAt: daysAgoKey(1),
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'exp-sample-4',
      amountCentavos: 124000,
      categoryId: 'cat-groceries',
      note: 'Weekly market & pantry restock',
      spentAt: daysAgoKey(1),
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'exp-sample-5',
      amountCentavos: 189900,
      categoryId: 'cat-bills',
      note: 'Fiber internet monthly bill',
      spentAt: daysAgoKey(2),
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'exp-sample-6',
      amountCentavos: 42000,
      categoryId: 'cat-food',
      note: 'Dinner with friends',
      spentAt: daysAgoKey(3),
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

/**
 * Generates sample earnings for the current month.
 */
export function createSampleIncome(nowIso: string = new Date().toISOString()): IncomeEntry[] {
  return [
    {
      id: 'inc-sample-1',
      amountCentavos: 2500000,
      source: 'Monthly salary',
      receivedAt: daysAgoKey(3),
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'inc-sample-2',
      amountCentavos: 450000,
      source: 'Freelance project',
      receivedAt: daysAgoKey(1),
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export interface SampleData {
  expenses: Expense[];
  income: IncomeEntry[];
  budget: BudgetConfig;
}

/**
 * Generates a full set of sample data (budget, earnings, expenses, and dates)
 * so users can visualize the app end-to-end.
 */
export function createSampleData(nowIso: string = new Date().toISOString()): SampleData {
  const expenses = createSampleExpenses(nowIso);
  const income = createSampleIncome(nowIso);
  const budget: BudgetConfig = {
    budgetCentavos: 1200000,
    budgetPeriod: 'monthly',
    budgetStartDate: `${toLocalDateKey().slice(0, 7)}-01`,
  };
  return { expenses, income, budget };
}
