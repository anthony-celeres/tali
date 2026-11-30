import * as Crypto from 'expo-crypto';
import { create } from 'zustand';

import { repository } from '@/src/db/client';
import { createSampleData, DEFAULT_SETTINGS } from '@/src/db/seed';
import { toLocalDateKey, toMonthKey } from '@/src/domain/summary';
import type { AppSettings, BudgetConfig, Category, CurrencyCode, Expense, IncomeEntry, ThemeMode } from '@/src/domain/types';
import { parseTransactionsCsv } from '@/src/services/importService';

interface AddExpenseInput {
  amountCentavos: number;
  categoryId: string;
  note: string;
  spentAt?: string;
}

interface UpdateExpenseInput {
  id: string;
  amountCentavos: number;
  categoryId: string;
  note: string;
  spentAt: string;
}

type IncomeInput = Pick<IncomeEntry, 'amountCentavos' | 'source' | 'receivedAt'> & { id?: string };

interface KwartaState {
  isHydrated: boolean;
  isLoading: boolean;
  settings: AppSettings;
  categories: Category[];
  expenses: Expense[];
  income: IncomeEntry[];
  selectedMonth: string;
  activeCategoryFilter: string | null;

  hydrate: () => Promise<void>;
  saveIncome: (input: IncomeInput) => Promise<void>;
  deleteIncome: (id: string) => Promise<void>;
  setSelectedMonth: (monthKey: string) => void;
  setActiveCategoryFilter: (categoryId: string | null) => void;

  addExpense: (input: AddExpenseInput) => Promise<void>;
  updateExpense: (input: UpdateExpenseInput) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  resetFinancialData: () => Promise<void>;
  loadSampleData: () => Promise<void>;

  addCategory: (name: string, icon: string, color: string) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  importTransactionsCsv: (csvText: string, defaultCategoryColor: string) => Promise<{ importedCount: number; skipped: number }>;

  updateCurrency: (currency: CurrencyCode) => Promise<void>;
  updateThemeMode: (themeMode: ThemeMode) => Promise<void>;
  updateBudget: (budget: BudgetConfig) => Promise<void>;
}

function generateId(): string {
  try {
    return Crypto.randomUUID();
  } catch {
    return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }
}

let pendingWrite: Promise<unknown> = Promise.resolve();

function serialize<Args extends unknown[]>(write: (...args: Args) => Promise<void>) {
  return (...args: Args) => {
    const result = pendingWrite.then(() => write(...args));
    pendingWrite = result.catch(() => undefined);
    return result;
  };
}

export const useKwartaStore = create<KwartaState>((set, get) => ({
  isHydrated: false,
  isLoading: false,
  settings: DEFAULT_SETTINGS,
  categories: [],
  expenses: [],
  income: [],
  selectedMonth: toMonthKey(),
  activeCategoryFilter: null,

  hydrate: async () => {
    if (get().isHydrated || get().isLoading) return;
    set({ isLoading: true });
    try {
      const data = await repository.init();
      set({
        settings: data.settings,
        categories: data.categories,
        expenses: data.expenses,
        income: data.income,
        isHydrated: true,
        isLoading: false,
      });
    } catch (err) {
      console.error('Failed to hydrate Tali store:', err);
      set({ isLoading: false, isHydrated: true });
    }
  },

  saveIncome: serialize(async ({ id, amountCentavos, source, receivedAt }) => {
    const { income } = get();
    const existing = income.find((entry) => entry.id === id);
    if (id && !existing) throw new Error('Income entry no longer exists.');
    const now = new Date().toISOString();
    const entry: IncomeEntry = {
      id: existing?.id ?? generateId(),
      amountCentavos,
      source: source.trim(),
      receivedAt,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    await repository.saveIncome(entry);
    set((state) => ({ income: [entry, ...state.income.filter((item) => item.id !== entry.id)] }));
  }),

  deleteIncome: serialize(async (id) => {
    await repository.deleteIncome(id);
    set((state) => ({ income: state.income.filter((entry) => entry.id !== id) }));
  }),

  setSelectedMonth: (monthKey) => set({ selectedMonth: monthKey }),

  setActiveCategoryFilter: (categoryId) =>
    set((state) => ({
      activeCategoryFilter: state.activeCategoryFilter === categoryId ? null : categoryId,
    })),

  addExpense: serialize(async ({ amountCentavos, categoryId, note, spentAt }) => {
    const nowIso = new Date().toISOString();
    const expense: Expense = {
      id: generateId(),
      amountCentavos,
      categoryId,
      note: note.trim(),
      spentAt: spentAt ?? toLocalDateKey(),
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    await repository.addExpense(expense);
    set((state) => ({ expenses: [expense, ...state.expenses] }));
  }),

  updateExpense: serialize(async ({ id, amountCentavos, categoryId, note, spentAt }) => {
    const existing = get().expenses.find((e) => e.id === id);
    if (!existing) return;
    const updated: Expense = {
      ...existing,
      amountCentavos,
      categoryId,
      note: note.trim(),
      spentAt,
      updatedAt: new Date().toISOString(),
    };
    await repository.updateExpense(updated);
    set((state) => ({
      expenses: state.expenses.map((e) => (e.id === id ? updated : e)),
    }));
  }),

  deleteExpense: serialize(async (id) => {
    await repository.deleteExpense(id);
    set((state) => ({
      expenses: state.expenses.filter((e) => e.id !== id),
    }));
  }),

  resetFinancialData: serialize(async () => {
    await repository.resetFinancialData();
    set((state) => ({
      expenses: [],
      income: [],
      settings: { ...state.settings, budgetCentavos: 0, budgetPeriod: 'monthly', budgetStartDate: null, budgetLimits: null },
      selectedMonth: toMonthKey(),
      activeCategoryFilter: null,
    }));
  }),

  loadSampleData: serialize(async () => {
    const sampleData = createSampleData();
    await repository.loadSampleData(sampleData);
    const data = await repository.init();
    set({
      expenses: data.expenses,
      income: data.income,
      settings: data.settings,
      selectedMonth: toMonthKey(),
      activeCategoryFilter: null,
    });
  }),

  addCategory: serialize(async (name, icon, color) => {
    const nowIso = new Date().toISOString();
    const maxOrder = get().categories.reduce((max, c) => Math.max(max, c.sortOrder), 0);
    const category: Category = {
      id: generateId(),
      name: name.trim(),
      icon,
      color,
      sortOrder: maxOrder + 1,
      isArchived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    set((state) => ({ categories: [...state.categories, category] }));
    await repository.addCategory(category);
  }),

  deleteCategory: serialize(async (id) => {
    await repository.toggleArchiveCategory(id, true);
    set((state) => ({
      categories: state.categories.map((category) =>
        category.id === id ? { ...category, isArchived: true } : category
      ),
      activeCategoryFilter: state.activeCategoryFilter === id ? null : state.activeCategoryFilter,
    }));
  }),

  importTransactionsCsv: async (csvText, defaultCategoryColor) => {
    let summary = { importedCount: 0, skipped: 0 };
    await serialize(async () => {
      const state = get();
      const parsed = parseTransactionsCsv(
        csvText,
        state.categories,
        state.expenses,
        state.income,
        state.settings.currency,
      );

      const nowIso = new Date().toISOString();
      let maxOrder = state.categories.reduce((max, c) => Math.max(max, c.sortOrder), 0);
      const createdCategories: Category[] = [];
      const categoryByName = new Map(
        state.categories.map((c) => [c.name.trim().toLowerCase(), c.id]),
      );

      for (const item of parsed.newCategories) {
        maxOrder += 1;
        const cat: Category = {
          id: generateId(),
          name: item.name,
          icon: 'circle-ellipsis',
          color: defaultCategoryColor,
          sortOrder: maxOrder,
          isArchived: false,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        await repository.addCategory(cat);
        createdCategories.push(cat);
        categoryByName.set(cat.name.trim().toLowerCase(), cat.id);
      }

      const addedExpenses: Expense[] = [];
      for (const exp of parsed.expenses) {
        const categoryId = categoryByName.get(exp.categoryName.trim().toLowerCase()) ?? '';
        if (!categoryId) continue;
        const record: Expense = {
          id: exp.id ?? generateId(),
          amountCentavos: exp.amountCentavos,
          categoryId,
          note: exp.note,
          spentAt: exp.spentAt,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        await repository.addExpense(record);
        addedExpenses.push(record);
      }

      const addedIncome: IncomeEntry[] = [];
      for (const inc of parsed.income) {
        const record: IncomeEntry = {
          id: inc.id ?? generateId(),
          amountCentavos: inc.amountCentavos,
          source: inc.source,
          receivedAt: inc.receivedAt,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        await repository.saveIncome(record);
        addedIncome.push(record);
      }

      set((current) => ({
        categories: [...current.categories, ...createdCategories],
        expenses: [...addedExpenses, ...current.expenses],
        income: [...addedIncome, ...current.income],
      }));

      summary = {
        importedCount: addedExpenses.length + addedIncome.length,
        skipped: parsed.skipped,
      };
    })();
    return summary;
  },

  updateCurrency: serialize(async (currency) => {
    const next = { ...get().settings, currency };
    await repository.updateSettings(next);
    set({ settings: next });
  }),

  updateThemeMode: serialize(async (themeMode) => {
    const next = { ...get().settings, themeMode };
    await repository.updateSettings(next);
    set({ settings: next });
  }),

  updateBudget: serialize(async (budget) => {
    const next = { ...get().settings, ...budget, budgetLimits: budget.budgetLimits ?? null };
    await repository.updateSettings(next);
    set({ settings: next });
  }),
}));
