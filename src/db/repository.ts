import type { AppSettings, Category, Expense, IncomeEntry, WalletBalance } from '@/src/domain/types';
import type { SampleData } from './seed';

export interface KwartaRepository {
  init(): Promise<{
    settings: AppSettings;
    categories: Category[];
    expenses: Expense[];
    income: IncomeEntry[];
    wallet: WalletBalance | null;
  }>;
  saveWallet(wallet: WalletBalance): Promise<void>;
  saveIncome(entry: IncomeEntry): Promise<void>;
  deleteIncome(id: string): Promise<void>;
  addExpense(expense: Expense): Promise<void>;
  updateExpense(expense: Expense): Promise<void>;
  deleteExpense(id: string): Promise<void>;
  resetFinancialData(): Promise<void>;
  loadSampleData(data: SampleData): Promise<void>;
  addCategory(category: Category): Promise<void>;
  toggleArchiveCategory(id: string, isArchived: boolean): Promise<void>;
  updateSettings(settings: AppSettings): Promise<void>;
}
