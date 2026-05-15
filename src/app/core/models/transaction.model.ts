export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  userId: string;
  categoryId: string;
  categoryName?: string;
  categoryIcon?: string;
  categoryColor?: string;
  type: TransactionType;
  amount: number;
  description: string;
  date: Date | string;
  notes?: string;
  createdAt: Date;
}

export interface TransactionFilters {
  startDate?: Date | null;
  endDate?: Date | null;
  categoryId?: string;
  type?: TransactionType | 'all';
  search?: string;
}

export interface TransactionSummary {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  savings: number;
}
