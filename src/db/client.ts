import { eq, desc } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

import type { AppSettings, Category, CurrencyCode, Expense, ThemeMode } from '@/src/domain/types';
import type { KwartaRepository } from './repository';
import { categoriesTable, expensesTable, incomeTable, settingsTable, walletTable } from './schema';
import { createDefaultCategories, DEFAULT_SETTINGS } from './seed';

const DB_NAME = 'kwarta.db';

function getDb() {
  const sqlite = openDatabaseSync(DB_NAME);
  return { sqlite, db: drizzle(sqlite) };
}

function runMigrations(sqlite: ReturnType<typeof openDatabaseSync>) {
  sqlite.execSync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY,
      currency TEXT NOT NULL DEFAULT 'PHP',
      theme_mode TEXT NOT NULL DEFAULT 'system',
      monthly_budget_centavos INTEGER NOT NULL DEFAULT 0,
      budget_period TEXT NOT NULL DEFAULT 'monthly',
      budget_start_date TEXT,
      budget_limits TEXT,
      reminder_enabled INTEGER NOT NULL DEFAULT 0,
      reminder_time TEXT NOT NULL DEFAULT '20:00'
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      icon TEXT NOT NULL,
      color TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_archived INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      amount_centavos INTEGER NOT NULL,
      category_id TEXT NOT NULL REFERENCES categories(id),
      note TEXT NOT NULL DEFAULT '',
      spent_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_expenses_spent_at ON expenses(spent_at DESC);
    CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category_id);

    CREATE TABLE IF NOT EXISTS wallet (
      id INTEGER PRIMARY KEY,
      amount_centavos INTEGER NOT NULL,
      set_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS income_entries (
      id TEXT PRIMARY KEY,
      amount_centavos INTEGER NOT NULL CHECK (amount_centavos > 0),
      source TEXT NOT NULL,
      received_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
  const columns = sqlite.getAllSync<{ name: string }>('PRAGMA table_info(settings)');
  if (!columns.some(({ name }) => name === 'budget_period')) {
    sqlite.execSync("ALTER TABLE settings ADD COLUMN budget_period TEXT NOT NULL DEFAULT 'monthly'");
  }
  if (!columns.some(({ name }) => name === 'budget_start_date')) {
    sqlite.execSync('ALTER TABLE settings ADD COLUMN budget_start_date TEXT');
  }
  if (!columns.some(({ name }) => name === 'budget_limits')) {
    sqlite.execSync('ALTER TABLE settings ADD COLUMN budget_limits TEXT');
  }
  if (!columns.some(({ name }) => name === 'theme_mode')) {
    sqlite.execSync("ALTER TABLE settings ADD COLUMN theme_mode TEXT NOT NULL DEFAULT 'system'");
  }
}

export const repository: KwartaRepository = {
  async init() {
    const { sqlite, db } = getDb();
    runMigrations(sqlite);

    let settingsRows = await db.select().from(settingsTable);
    if (settingsRows.length === 0) {
      await db.insert(settingsTable).values({
        id: 1,
        currency: DEFAULT_SETTINGS.currency,
        themeMode: DEFAULT_SETTINGS.themeMode,
        budgetCentavos: DEFAULT_SETTINGS.budgetCentavos,
        reminderEnabled: DEFAULT_SETTINGS.reminderEnabled,
        reminderTime: DEFAULT_SETTINGS.reminderTime,
      });
      settingsRows = await db.select().from(settingsTable);
    }

    let categoryRows = await db.select().from(categoriesTable).orderBy(categoriesTable.sortOrder);
    if (categoryRows.length === 0) {
      const defaults = createDefaultCategories();
      await db.insert(categoriesTable).values(defaults);
      categoryRows = await db.select().from(categoriesTable).orderBy(categoriesTable.sortOrder);
    }

    const expenseRows = await db
      .select()
      .from(expensesTable)
      .orderBy(desc(expensesTable.spentAt), desc(expensesTable.createdAt));

    const s = settingsRows[0];
    const themeMode: ThemeMode =
      s?.themeMode === 'light' || s?.themeMode === 'dark' ? s.themeMode : 'system';
    const settings: AppSettings = {
      currency: (s?.currency as CurrencyCode) ?? DEFAULT_SETTINGS.currency,
      themeMode,
      budgetCentavos: s?.budgetCentavos ?? DEFAULT_SETTINGS.budgetCentavos,
      budgetPeriod: s?.budgetPeriod === 'daily' || s?.budgetPeriod === 'weekly' ? s.budgetPeriod : 'monthly',
      budgetStartDate: s?.budgetStartDate ?? null,
      budgetLimits: s?.budgetLimits ?? null,
      reminderEnabled: Boolean(s?.reminderEnabled),
      reminderTime: s?.reminderTime ?? DEFAULT_SETTINGS.reminderTime,
    };

    const categories: Category[] = categoryRows.map((c) => ({
      ...c,
      isArchived: Boolean(c.isArchived),
    }));

    const expenses: Expense[] = expenseRows.map((e) => ({ ...e }));

    const [wallet] = await db.select({
      amountCentavos: walletTable.amountCentavos,
      setAt: walletTable.setAt,
    }).from(walletTable).where(eq(walletTable.id, 1));

    const income = await db.select().from(incomeTable);
    return { settings, categories, expenses, income, wallet: wallet ?? null };
  },

  async saveWallet(wallet) {
    const { db } = getDb();
    await db.insert(walletTable).values({ id: 1, ...wallet }).onConflictDoUpdate({
      target: walletTable.id,
      set: wallet,
    });
  },

  async saveIncome(entry) {
    const { db } = getDb();
    await db.insert(incomeTable).values(entry).onConflictDoUpdate({
      target: incomeTable.id,
      set: {
        amountCentavos: entry.amountCentavos,
        source: entry.source,
        receivedAt: entry.receivedAt,
        updatedAt: entry.updatedAt,
      },
    });
  },

  async deleteIncome(id) {
    const { db } = getDb();
    await db.delete(incomeTable).where(eq(incomeTable.id, id));
  },

  async addExpense(expense) {
    const { db } = getDb();
    await db.insert(expensesTable).values(expense);
  },

  async updateExpense(expense) {
    const { db } = getDb();
    await db
      .update(expensesTable)
      .set({
        amountCentavos: expense.amountCentavos,
        categoryId: expense.categoryId,
        note: expense.note,
        spentAt: expense.spentAt,
        updatedAt: expense.updatedAt,
      })
      .where(eq(expensesTable.id, expense.id));
  },

  async deleteExpense(id) {
    const { db } = getDb();
    await db.delete(expensesTable).where(eq(expensesTable.id, id));
  },

  async resetFinancialData() {
    const { db } = getDb();
    db.transaction((tx) => {
      tx.delete(expensesTable).run();
      tx.delete(incomeTable).run();
      tx.delete(walletTable).run();
      tx.update(settingsTable).set({ budgetCentavos: 0, budgetPeriod: 'monthly', budgetStartDate: null, budgetLimits: null }).where(eq(settingsTable.id, 1)).run();
    });
  },

  async loadSampleData(data) {
    const { db } = getDb();
    for (const exp of data.expenses) {
      await db.insert(expensesTable).values(exp).onConflictDoNothing();
    }
    for (const inc of data.income) {
      await db.insert(incomeTable).values(inc).onConflictDoNothing();
    }
    await db.delete(walletTable);
    await db
      .update(settingsTable)
      .set({
        budgetCentavos: data.budget.budgetCentavos,
        budgetPeriod: data.budget.budgetPeriod,
        budgetStartDate: data.budget.budgetStartDate,
        budgetLimits: data.budget.budgetLimits ?? null,
      })
      .where(eq(settingsTable.id, 1));
  },

  async addCategory(category) {
    const { db } = getDb();
    await db.insert(categoriesTable).values(category);
  },

  async toggleArchiveCategory(id, isArchived) {
    const { db } = getDb();
    await db
      .update(categoriesTable)
      .set({ isArchived, updatedAt: new Date().toISOString() })
      .where(eq(categoriesTable.id, id));
  },

  async updateSettings(settings) {
    const { db } = getDb();
    await db
      .update(settingsTable)
      .set({
        currency: settings.currency,
        themeMode: settings.themeMode ?? 'system',
        budgetCentavos: settings.budgetCentavos,
        budgetPeriod: settings.budgetPeriod,
        budgetStartDate: settings.budgetStartDate,
        budgetLimits: settings.budgetLimits ?? null,
        reminderEnabled: settings.reminderEnabled,
        reminderTime: settings.reminderTime,
      })
      .where(eq(settingsTable.id, 1));
  },
};
