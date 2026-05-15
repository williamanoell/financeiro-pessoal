import { Injectable } from '@angular/core';
import { AuthService } from './auth.service';
import { CategoryService } from './category.service';
import { TransactionService } from './transaction.service';
import { GoalService } from './goal.service';
import { v4 as uuidv4 } from '../utils/uuid.util';
import { format, subDays, subMonths } from 'date-fns';

const SEED_KEY = 'fp_seed_done';

@Injectable({ providedIn: 'root' })
export class SeedService {
  constructor(
    private authService: AuthService,
    private categoryService: CategoryService,
    private transactionService: TransactionService,
    private goalService: GoalService
  ) {}

  seedIfNeeded(): void {
    const user = this.authService.currentUser();
    if (!user) return;
    const key = `${SEED_KEY}_${user.id}`;
    if (localStorage.getItem(key)) return;

    this.categoryService.loadCategories();
    const categories = this.categoryService.categories();
    if (categories.length === 0) return;

    const getCatId = (name: string) => categories.find((c) => c.name === name)?.id || categories[0].id;

    const now = new Date();
    const transactions = [
      // Current month
      { type: 'income' as const, categoryId: getCatId('Salário'), description: 'Salário Mensal', amount: 6500, date: format(now, 'yyyy-MM-01') },
      { type: 'income' as const, categoryId: getCatId('Freelance'), description: 'Projeto Web', amount: 1200, date: format(subDays(now, 5), 'yyyy-MM-dd') },
      { type: 'expense' as const, categoryId: getCatId('Moradia'), description: 'Aluguel', amount: 1800, date: format(now, 'yyyy-MM-05') },
      { type: 'expense' as const, categoryId: getCatId('Alimentação'), description: 'Supermercado', amount: 450, date: format(subDays(now, 3), 'yyyy-MM-dd') },
      { type: 'expense' as const, categoryId: getCatId('Transporte'), description: 'Combustível', amount: 200, date: format(subDays(now, 4), 'yyyy-MM-dd') },
      { type: 'expense' as const, categoryId: getCatId('Saúde'), description: 'Farmácia', amount: 150, date: format(subDays(now, 7), 'yyyy-MM-dd') },
      { type: 'expense' as const, categoryId: getCatId('Lazer'), description: 'Cinema e Jantar', amount: 180, date: format(subDays(now, 9), 'yyyy-MM-dd') },
      { type: 'expense' as const, categoryId: getCatId('Tecnologia'), description: 'Spotify + Netflix', amount: 55, date: format(subDays(now, 2), 'yyyy-MM-dd') },
      // Last month
      { type: 'income' as const, categoryId: getCatId('Salário'), description: 'Salário Mensal', amount: 6500, date: format(subMonths(now, 1), 'yyyy-MM-01') },
      { type: 'expense' as const, categoryId: getCatId('Moradia'), description: 'Aluguel', amount: 1800, date: format(subMonths(now, 1), 'yyyy-MM-05') },
      { type: 'expense' as const, categoryId: getCatId('Alimentação'), description: 'Mercado', amount: 520, date: format(subMonths(now, 1), 'yyyy-MM-12') },
      { type: 'expense' as const, categoryId: getCatId('Educação'), description: 'Curso Online', amount: 197, date: format(subMonths(now, 1), 'yyyy-MM-15') },
      { type: 'expense' as const, categoryId: getCatId('Transporte'), description: 'Uber', amount: 120, date: format(subMonths(now, 1), 'yyyy-MM-20') },
      { type: 'income' as const, categoryId: getCatId('Investimentos'), description: 'Rendimento CDB', amount: 320, date: format(subMonths(now, 1), 'yyyy-MM-28') },
      // 2 months ago
      { type: 'income' as const, categoryId: getCatId('Salário'), description: 'Salário Mensal', amount: 6500, date: format(subMonths(now, 2), 'yyyy-MM-01') },
      { type: 'expense' as const, categoryId: getCatId('Moradia'), description: 'Aluguel', amount: 1800, date: format(subMonths(now, 2), 'yyyy-MM-05') },
      { type: 'expense' as const, categoryId: getCatId('Alimentação'), description: 'Supermercado', amount: 480, date: format(subMonths(now, 2), 'yyyy-MM-10') },
      { type: 'expense' as const, categoryId: getCatId('Roupas'), description: 'Compras Online', amount: 340, date: format(subMonths(now, 2), 'yyyy-MM-18') },
    ];

    const stored: any[] = JSON.parse(localStorage.getItem('fp_transactions') || '[]');
    for (const t of transactions) {
      stored.push({ id: uuidv4(), userId: user.id, ...t, createdAt: new Date() });
    }
    localStorage.setItem('fp_transactions', JSON.stringify(stored));

    const goalsStored: any[] = JSON.parse(localStorage.getItem('fp_goals') || '[]');
    goalsStored.push(
      { id: uuidv4(), userId: user.id, name: 'Viagem para Europa', description: 'Férias dos sonhos', targetAmount: 15000, currentAmount: 3500, deadline: format(subMonths(now, -8), 'yyyy-MM-dd'), status: 'active', icon: 'flight', color: '#0984E3', createdAt: new Date() },
      { id: uuidv4(), userId: user.id, name: 'Reserva de Emergência', description: '6 meses de despesas', targetAmount: 18000, currentAmount: 12000, deadline: format(subMonths(now, -3), 'yyyy-MM-dd'), status: 'active', icon: 'savings', color: '#00B894', createdAt: new Date() },
      { id: uuidv4(), userId: user.id, name: 'Notebook Novo', description: 'Para trabalho', targetAmount: 4500, currentAmount: 4500, deadline: format(subMonths(now, -1), 'yyyy-MM-dd'), status: 'completed', icon: 'computer', color: '#6C5CE7', createdAt: new Date() },
    );
    localStorage.setItem('fp_goals', JSON.stringify(goalsStored));

    localStorage.setItem(key, 'true');
    this.transactionService.loadTransactions();
    this.goalService.loadGoals();
  }
}
