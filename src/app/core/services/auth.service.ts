import { Injectable, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { User, AuthCredentials, RegisterData } from '../models/user.model';
import { v4 as uuidv4 } from '../utils/uuid.util';

const USERS_KEY = 'fp_users';
const CURRENT_USER_KEY = 'fp_current_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private currentUserSignal = signal<User | null>(this.loadCurrentUser());

  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUserSignal() !== null);

  constructor(private router: Router) {}

  login(credentials: AuthCredentials): { success: boolean; error?: string } {
    const users = this.getUsers();
    const user = users.find(
      (u) => u.email === credentials.email && u.password === credentials.password
    );
    if (!user) {
      return { success: false, error: 'E-mail ou senha inválidos.' };
    }
    this.setCurrentUser(user);
    return { success: true };
  }

  register(data: RegisterData): { success: boolean; error?: string } {
    const users = this.getUsers();
    if (users.find((u) => u.email === data.email)) {
      return { success: false, error: 'E-mail já cadastrado.' };
    }
    const newUser: User = {
      id: uuidv4(),
      name: data.name,
      email: data.email,
      password: data.password,
      createdAt: new Date(),
    };
    users.push(newUser);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    this.setCurrentUser(newUser);
    return { success: true };
  }

  logout(): void {
    localStorage.removeItem(CURRENT_USER_KEY);
    this.currentUserSignal.set(null);
    this.router.navigate(['/auth/login']);
  }

  updateProfile(updates: Partial<Pick<User, 'name' | 'avatar'>>): void {
    const user = this.currentUserSignal();
    if (!user) return;
    const updated = { ...user, ...updates };
    const users = this.getUsers().map((u) => (u.id === updated.id ? updated : u));
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    this.setCurrentUser(updated);
  }

  private setCurrentUser(user: User): void {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
    this.currentUserSignal.set(user);
  }

  private loadCurrentUser(): User | null {
    const stored = localStorage.getItem(CURRENT_USER_KEY);
    return stored ? JSON.parse(stored) : null;
  }

  private getUsers(): User[] {
    const stored = localStorage.getItem(USERS_KEY);
    return stored ? JSON.parse(stored) : [];
  }
}
