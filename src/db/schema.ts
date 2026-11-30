import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { BudgetLimits } from '@/src/domain/types';

export const settingsTable = sqliteTable('settings', {
  id: integer('id').primaryKey(),
  currency: text('currency').notNull().default('PHP'),
  themeMode: text('theme_mode').notNull().default('system'),
  budgetCentavos: integer('monthly_budget_centavos').notNull().default(0),
  budgetPeriod: text('budget_period').notNull().default('monthly'),
  budgetStartDate: text('budget_start_date'),
  budgetLimits: text('budget_limits', { mode: 'json' }).$type<BudgetLimits>(),
  reminderEnabled: integer('reminder_enabled', { mode: 'boolean' }).notNull().default(false),
  reminderTime: text('reminder_time').notNull().default('20:00'),
});

export const walletTable = sqliteTable('wallet', {
  id: integer('id').primaryKey(),
  amountCentavos: integer('amount_centavos').notNull(),
  setAt: text('set_at').notNull(),
});

export const categoriesTable = sqliteTable('categories', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  icon: text('icon').notNull(),
  color: text('color').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const expensesTable = sqliteTable('expenses', {
  id: text('id').primaryKey(),
  amountCentavos: integer('amount_centavos').notNull(),
  categoryId: text('category_id')
    .notNull()
    .references(() => categoriesTable.id),
  note: text('note').notNull().default(''),
  spentAt: text('spent_at').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const incomeTable = sqliteTable('income_entries', {
  id: text('id').primaryKey(),
  amountCentavos: integer('amount_centavos').notNull(),
  source: text('source').notNull(),
  receivedAt: text('received_at').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});
