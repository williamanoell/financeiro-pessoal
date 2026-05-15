import { Injectable, signal, computed } from '@angular/core';
import { Category, CategoryType } from '../models/category.model';
import { AuthService } from './auth.service';
import { v4 as uuidv4 } from '../utils/uuid.util';

const CATEGORIES_KEY = 'fp_categories';

const DEFAULT_CATEGORIES: Omit<Category, 'id' | 'userId' | 'createdAt'>[] = [
  { name: 'Salário', type: 'income', icon: 'payments', color: '#4CAF50' },
  { name: 'Freelance', type: 'income', icon: 'work', color: '#8BC34A' },
  { name: 'Investimentos', type: 'income', icon: 'trending_up', color: '#2196F3' },
  { name: 'Outros (Receita)', type: 'income', icon: 'add_circle', color: '#00BCD4' },
  { name: 'Alimentação', type: 'expense', icon: 'restaurant', color: '#FF5722' },
  { name: 'Transporte', type: 'expense', icon: 'directions_car', color: '#FF9800' },
  { name: 'Moradia', type: 'expense', icon: 'home', color: '#9C27B0' },
  { name: 'Saúde', type: 'expense', icon: 'local_hospital', color: '#F44336' },
  { name: 'Educação', type: 'expense', icon: 'school', color: '#3F51B5' },
  { name: 'Lazer', type: 'expense', icon: 'sports_esports', color: '#E91E63' },
  { name: 'Roupas', type: 'expense', icon: 'checkroom', color: '#795548' },
  { name: 'Tecnologia', type: 'expense', icon: 'devices', color: '#607D8B' },
  { name: 'Outros (Despesa)', type: 'expense', icon: 'remove_circle', color: '#9E9E9E' },
];

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private categoriesSignal = signal<Category[]>([]);

  readonly categories = this.categoriesSignal.asReadonly();
  readonly incomeCategories = computed(() =>
    this.categoriesSignal().filter((c) => c.type === 'income')
  );
  readonly expenseCategories = computed(() =>
    this.categoriesSignal().filter((c) => c.type === 'expense')
  );

  constructor(private authService: AuthService) {
    this.loadCategories();
  }

  loadCategories(): void {
    const user = this.authService.currentUser();
    if (!user) {
      this.categoriesSignal.set([]);
      return;
    }
    const all: Category[] = JSON.parse(localStorage.getItem(CATEGORIES_KEY) || '[]');
    const userCats = all.filter((c) => c.userId === user.id);
    if (userCats.length === 0) {
      this.initDefaultCategories(user.id);
      return;
    }
    this.categoriesSignal.set(userCats);
  }

  create(data: Omit<Category, 'id' | 'userId' | 'createdAt'>): Category {
    const user = this.authService.currentUser()!;
    const category: Category = { id: uuidv4(), userId: user.id, ...data, createdAt: new Date() };
    const all: Category[] = JSON.parse(localStorage.getItem(CATEGORIES_KEY) || '[]');
    all.push(category);
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(all));
    this.loadCategories();
    return category;
  }

  update(id: string, data: Partial<Omit<Category, 'id' | 'userId' | 'createdAt'>>): void {
    const all: Category[] = JSON.parse(localStorage.getItem(CATEGORIES_KEY) || '[]');
    const idx = all.findIndex((c) => c.id === id);
    if (idx !== -1) all[idx] = { ...all[idx], ...data };
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(all));
    this.loadCategories();
  }

  delete(id: string): void {
    const all: Category[] = JSON.parse(localStorage.getItem(CATEGORIES_KEY) || '[]');
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(all.filter((c) => c.id !== id)));
    this.loadCategories();
  }

  getCategoryById(id: string): Category | undefined {
    return this.categoriesSignal().find((c) => c.id === id);
  }

  private initDefaultCategories(userId: string): void {
    const all: Category[] = JSON.parse(localStorage.getItem(CATEGORIES_KEY) || '[]');
    const defaults = DEFAULT_CATEGORIES.map((d) => ({
      id: uuidv4(),
      userId,
      ...d,
      createdAt: new Date(),
    }));
    all.push(...defaults);
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(all));
    this.categoriesSignal.set(defaults);
  }
}
