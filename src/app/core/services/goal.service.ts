import { Injectable, signal } from '@angular/core';
import { Goal } from '../models/goal.model';
import { AuthService } from './auth.service';
import { v4 as uuidv4 } from '../utils/uuid.util';

const GOALS_KEY = 'fp_goals';

@Injectable({ providedIn: 'root' })
export class GoalService {
  private goalsSignal = signal<Goal[]>([]);

  readonly goals = this.goalsSignal.asReadonly();

  constructor(private authService: AuthService) {
    this.loadGoals();
  }

  loadGoals(): void {
    const user = this.authService.currentUser();
    if (!user) { this.goalsSignal.set([]); return; }
    const all: Goal[] = JSON.parse(localStorage.getItem(GOALS_KEY) || '[]');
    this.goalsSignal.set(all.filter((g) => g.userId === user.id));
  }

  create(data: Omit<Goal, 'id' | 'userId' | 'createdAt'>): Goal {
    const user = this.authService.currentUser()!;
    const goal: Goal = { id: uuidv4(), userId: user.id, ...data, createdAt: new Date() };
    const all: Goal[] = JSON.parse(localStorage.getItem(GOALS_KEY) || '[]');
    all.push(goal);
    localStorage.setItem(GOALS_KEY, JSON.stringify(all));
    this.loadGoals();
    return goal;
  }

  update(id: string, data: Partial<Omit<Goal, 'id' | 'userId' | 'createdAt'>>): void {
    const all: Goal[] = JSON.parse(localStorage.getItem(GOALS_KEY) || '[]');
    const idx = all.findIndex((g) => g.id === id);
    if (idx !== -1) all[idx] = { ...all[idx], ...data };
    localStorage.setItem(GOALS_KEY, JSON.stringify(all));
    this.loadGoals();
  }

  delete(id: string): void {
    const all: Goal[] = JSON.parse(localStorage.getItem(GOALS_KEY) || '[]');
    localStorage.setItem(GOALS_KEY, JSON.stringify(all.filter((g) => g.id !== id)));
    this.loadGoals();
  }

  contribute(id: string, amount: number): void {
    const all: Goal[] = JSON.parse(localStorage.getItem(GOALS_KEY) || '[]');
    const idx = all.findIndex((g) => g.id === id);
    if (idx !== -1) {
      all[idx].currentAmount = Math.min(all[idx].currentAmount + amount, all[idx].targetAmount);
      if (all[idx].currentAmount >= all[idx].targetAmount) all[idx].status = 'completed';
    }
    localStorage.setItem(GOALS_KEY, JSON.stringify(all));
    this.loadGoals();
  }
}
