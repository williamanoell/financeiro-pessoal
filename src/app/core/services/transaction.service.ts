import { Injectable, signal, computed } from '@angular/core';
import { Transaction, TransactionFilters, TransactionSummary } from '../models/transaction.model';
import { AuthService } from './auth.service';
import { CategoryService } from './category.service';
import { v4 as uuidv4 } from '../utils/uuid.util';
import { startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns';

const TRANSACTIONS_KEY = 'fp_transactions';

@Injectable({ providedIn: 'root' })
export class TransactionService {
  private transactionsSignal = signal<Transaction[]>([]);
  private filtersSignal = signal<TransactionFilters>({
    type: 'all',
    startDate: startOfMonth(new Date()),
    endDate: endOfMonth(new Date()),
  });

  readonly transactions = this.transactionsSignal.asReadonly();
  readonly filters = this.filtersSignal.asReadonly();

  readonly filteredTransactions = computed(() => {
    const all = this.transactionsSignal();
    const f = this.filtersSignal();
    return all.filter((t) => {
      const date = typeof t.date === 'string' ? parseISO(t.date) : new Date(t.date);
      if (f.startDate && f.endDate && !isWithinInterval(date, { start: f.startDate, end: f.endDate })) return false;
      if (f.type && f.type !== 'all' && t.type !== f.type) return false;
      if (f.categoryId && t.categoryId !== f.categoryId) return false;
      if (f.search && !t.description.toLowerCase().includes(f.search.toLowerCase())) return false;
      return true;
    });
  });

  readonly summary = computed<TransactionSummary>(() => {
    const transactions = this.filteredTransactions();
    const totalIncome = transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const totalExpense = transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const balance = totalIncome - totalExpense;
    const savings = totalIncome > 0 ? ((balance / totalIncome) * 100) : 0;
    return { totalIncome, totalExpense, balance, savings };
  });

  readonly allTimeSummary = computed<TransactionSummary>(() => {
    const all = this.transactionsSignal();
    const totalIncome = all.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const totalExpense = all.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const balance = totalIncome - totalExpense;
    const savings = totalIncome > 0 ? ((balance / totalIncome) * 100) : 0;
    return { totalIncome, totalExpense, balance, savings };
  });

  constructor(
    private authService: AuthService,
    private categoryService: CategoryService
  ) {
    this.loadTransactions();
  }

  loadTransactions(): void {
    const user = this.authService.currentUser();
    if (!user) { this.transactionsSignal.set([]); return; }
    const all: Transaction[] = JSON.parse(localStorage.getItem(TRANSACTIONS_KEY) || '[]');
    const enriched = all.filter((t) => t.userId === user.id).map((t) => this.enrichTransaction(t));
    this.transactionsSignal.set(enriched.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
  }

  create(data: Omit<Transaction, 'id' | 'userId' | 'createdAt' | 'categoryName' | 'categoryIcon' | 'categoryColor'>): Transaction {
    const user = this.authService.currentUser()!;
    const transaction: Transaction = { id: uuidv4(), userId: user.id, ...data, createdAt: new Date() };
    const all: Transaction[] = JSON.parse(localStorage.getItem(TRANSACTIONS_KEY) || '[]');
    all.push(transaction);
    localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(all));
    this.loadTransactions();
    return transaction;
  }

  update(id: string, data: Partial<Omit<Transaction, 'id' | 'userId' | 'createdAt'>>): void {
    const all: Transaction[] = JSON.parse(localStorage.getItem(TRANSACTIONS_KEY) || '[]');
    const idx = all.findIndex((t) => t.id === id);
    if (idx !== -1) all[idx] = { ...all[idx], ...data };
    localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(all));
    this.loadTransactions();
  }

  delete(id: string): void {
    const all: Transaction[] = JSON.parse(localStorage.getItem(TRANSACTIONS_KEY) || '[]');
    localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(all.filter((t) => t.id !== id)));
    this.loadTransactions();
  }

  setFilters(filters: Partial<TransactionFilters>): void {
    this.filtersSignal.update((f) => ({ ...f, ...filters }));
  }

  resetFilters(): void {
    this.filtersSignal.set({
      type: 'all',
      startDate: startOfMonth(new Date()),
      endDate: endOfMonth(new Date()),
    });
  }

  getMonthlyEvolution(months = 6): { month: string; income: number; expense: number }[] {
    const all = this.transactionsSignal();
    const result = [];
    for (let i = months - 1; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const start = startOfMonth(date);
      const end = endOfMonth(date);
      const monthTx = all.filter((t) => {
        const d = typeof t.date === 'string' ? parseISO(t.date) : new Date(t.date);
        return isWithinInterval(d, { start, end });
      });
      result.push({
        month: date.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }),
        income: monthTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
        expense: monthTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
      });
    }
    return result;
  }

  getExpenseByCategory(): { name: string; value: number; color: string }[] {
    const f = this.filtersSignal();
    const all = this.transactionsSignal();
    const expenses = all.filter((t) => {
      if (t.type !== 'expense') return false;
      const date = typeof t.date === 'string' ? parseISO(t.date) : new Date(t.date);
      if (f.startDate && f.endDate && !isWithinInterval(date, { start: f.startDate, end: f.endDate })) return false;
      return true;
    });
    const grouped: Record<string, { name: string; value: number; color: string }> = {};
    for (const t of expenses) {
      const key = t.categoryName || 'Sem categoria';
      if (!grouped[key]) grouped[key] = { name: key, value: 0, color: t.categoryColor || '#9E9E9E' };
      grouped[key].value += t.amount;
    }
    return Object.values(grouped).sort((a, b) => b.value - a.value);
  }

  private enrichTransaction(t: Transaction): Transaction {
    const category = this.categoryService.getCategoryById(t.categoryId);
    return {
      ...t,
      categoryName: category?.name || 'Sem categoria',
      categoryIcon: category?.icon || 'help_outline',
      categoryColor: category?.color || '#9E9E9E',
    };
  }
}
