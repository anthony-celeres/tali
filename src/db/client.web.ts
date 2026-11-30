import type { AppSettings, Category, Expense, IncomeEntry, WalletBalance } from '@/src/domain/types';
import type { KwartaRepository } from './repository';
import { createDefaultCategories, DEFAULT_SETTINGS } from './seed';

const STORAGE_KEY = 'kwarta_offline_db_v1';

interface WebStoreShape {
  settings: AppSettings & { monthlyBudgetCentavos?: number };
  categories: Category[];
  expenses: Expense[];
  wallet?: WalletBalance;
  income?: IncomeEntry[];
}

function readWebStore(): WebStoreShape | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as WebStoreShape;
  } catch {
    return null;
  }
}

function writeWebStore(data: WebStoreShape, reportFailure = false): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    if (reportFailure) throw error;
    // Ignore storage quota errors in preview mode
  }
}

let memoryStore: WebStoreShape | null = null;

function getStore(): WebStoreShape {
  if (memoryStore) return memoryStore;
  const existing = readWebStore();
  if (existing) {
    const { monthlyBudgetCentavos, ...settings } = existing.settings;
    existing.settings = {
      ...DEFAULT_SETTINGS,
      ...settings,
      budgetCentavos: settings.budgetCentavos ?? monthlyBudgetCentavos ?? 0,
    };
    memoryStore = existing;
    return existing;
  }
  const initial: WebStoreShape = {
    settings: { ...DEFAULT_SETTINGS },
    categories: createDefaultCategories(),
    expenses: [],
  };
  memoryStore = initial;
  writeWebStore(initial);
  return initial;
}

export const repository: KwartaRepository = {
  async init() {
    const store = getStore();
    return {
      settings: { ...store.settings },
      categories: [...store.categories],
      expenses: [...store.expenses],
      income: [...(store.income ?? [])],
      wallet: store.wallet ?? null,
    };
  },

  async saveWallet(wallet) {
    const next = { ...getStore(), wallet };
    writeWebStore(next, true);
    memoryStore = next;
  },

  async saveIncome(entry) {
    const store = getStore();
    const income = [entry, ...(store.income ?? []).filter((item) => item.id !== entry.id)];
    const next = { ...store, income };
    writeWebStore(next, true);
    memoryStore = next;
  },

  async deleteIncome(id) {
    const store = getStore();
    const next = { ...store, income: (store.income ?? []).filter((item) => item.id !== id) };
    writeWebStore(next, true);
    memoryStore = next;
  },

  async addExpense(expense) {
    const store = getStore();
    const next = { ...store, expenses: [expense, ...store.expenses] };
    writeWebStore(next, true);
    memoryStore = next;
  },

  async updateExpense(expense) {
    const store = getStore();
    const next = { ...store, expenses: store.expenses.map((e) => (e.id === expense.id ? expense : e)) };
    writeWebStore(next, true);
    memoryStore = next;
  },

  async deleteExpense(id) {
    const store = getStore();
    const next = { ...store, expenses: store.expenses.filter((e) => e.id !== id) };
    writeWebStore(next, true);
    memoryStore = next;
  },

  async resetFinancialData() {
    const store = getStore();
    const next = {
      ...store,
      wallet: undefined,
      expenses: [],
      income: [],
      settings: { ...store.settings, budgetCentavos: 0, budgetPeriod: 'monthly' as const, budgetStartDate: null, budgetLimits: null },
    };
    writeWebStore(next, true);
    memoryStore = next;
  },

  async loadSampleData(data) {
    const store = getStore();
    const existingExpenseIds = new Set(store.expenses.map((e) => e.id));
    const expensesToAdd = data.expenses.filter((e) => !existingExpenseIds.has(e.id));
    const existingIncome = store.income ?? [];
    const existingIncomeIds = new Set(existingIncome.map((i) => i.id));
    const incomeToAdd = data.income.filter((i) => !existingIncomeIds.has(i.id));
    store.expenses = [...expensesToAdd, ...store.expenses];
    store.income = [...incomeToAdd, ...existingIncome];
    delete store.wallet;
    store.settings = { ...store.settings, ...data.budget, budgetLimits: data.budget.budgetLimits ?? null };
    writeWebStore(store);
  },

  async addCategory(category) {
    const store = getStore();
    store.categories = [...store.categories, category];
    writeWebStore(store);
  },

  async toggleArchiveCategory(id, isArchived) {
    const store = getStore();
    const now = new Date().toISOString();
    const categories = store.categories.map((c) =>
      c.id === id ? { ...c, isArchived, updatedAt: now } : c
    );
    const next = { ...store, categories };
    writeWebStore(next, true);
    memoryStore = next;
  },

  async updateSettings(settings) {
    const store = getStore();
    const next = { ...store, settings };
    writeWebStore(next, true);
    memoryStore = next;
  },
};
