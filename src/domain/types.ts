/**
 * Core domain types for Tali offline-first expense tracker.
 * All monetary amounts are stored as integer centavos to avoid floating-point rounding errors.
 */

export type CurrencyCode = 'PHP' | 'USD' | 'EUR' | 'JPY' | 'SGD';
export type ThemeMode = 'system' | 'light' | 'dark';

export interface WalletBalance {
  amountCentavos: number;
  setAt: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  sortOrder: number;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Expense {
  id: string;
  amountCentavos: number;
  categoryId: string;
  note: string;
  /** ISO-8601 date string (YYYY-MM-DD) for the expense day */
  spentAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface IncomeEntry {
  id: string;
  amountCentavos: number;
  source: string;
  receivedAt: string;
  createdAt: string;
  updatedAt: string;
}

export type BudgetPeriod = 'daily' | 'weekly' | 'monthly';
export type BudgetLimits = Partial<Record<BudgetPeriod, number>>;

export interface BudgetConfig {
  budgetCentavos: number;
  budgetPeriod: BudgetPeriod;
  budgetStartDate: string | null;
  budgetLimits?: BudgetLimits | null;
}

export interface AppSettings extends BudgetConfig {
  currency: CurrencyCode;
  themeMode?: ThemeMode;
  reminderEnabled: boolean;
  reminderTime: string;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  categoryName: string;
  color: string;
  icon: string;
  totalCentavos: number;
  percentage: number;
  count: number;
}

export interface BudgetStatus {
  budgetCentavos: number;
  spentCentavos: number;
  remainingCentavos: number;
  utilizationRatio: number;
  isOverBudget: boolean;
}
