import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule, RouterLink, ReactiveFormsModule,
    MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule,
    MatIconModule, MatProgressSpinnerModule, MatCheckboxModule,
  ],
  template: `
    <div class="auth-container">
      <div class="auth-left">
        <div class="auth-branding">
          <div class="brand-icon">
            <mat-icon>account_balance_wallet</mat-icon>
          </div>
          <h1>FinançasPro</h1>
          <p>Gerencie suas finanças com inteligência e simplicidade</p>
          <div class="features">
            @for (feat of features; track feat.icon) {
              <div class="feature-item">
                <mat-icon>{{ feat.icon }}</mat-icon>
                <span>{{ feat.text }}</span>
              </div>
            }
          </div>
        </div>
      </div>

      <div class="auth-right">
        <div class="auth-form-wrapper">
          <div class="auth-header">
            <h2>Bem-vindo de volta!</h2>
            <p>Entre na sua conta para continuar</p>
          </div>

          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="auth-form">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>E-mail</mat-label>
              <input matInput formControlName="email" type="email" placeholder="seu@email.com" autocomplete="email">
              @if (form.get('email')?.hasError('required') && form.get('email')?.touched) {
                <mat-error>E-mail é obrigatório</mat-error>
              }
              @if (form.get('email')?.hasError('email') && form.get('email')?.touched) {
                <mat-error>E-mail inválido</mat-error>
              }
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Senha</mat-label>
              <input matInput formControlName="password" [type]="showPassword() ? 'text' : 'password'" placeholder="••••••••" autocomplete="current-password">
              <button mat-icon-button matSuffix type="button" (click)="showPassword.set(!showPassword())">
                <mat-icon>{{ showPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              @if (form.get('password')?.hasError('required') && form.get('password')?.touched) {
                <mat-error>Senha é obrigatória</mat-error>
              }
            </mat-form-field>

            @if (errorMessage()) {
              <div class="error-alert">
                <mat-icon>error_outline</mat-icon>
                <span>{{ errorMessage() }}</span>
              </div>
            }

            <button
              mat-flat-button
              color="primary"
              class="submit-btn"
              type="submit"
              [disabled]="loading()">
              @if (loading()) {
                <mat-progress-spinner diameter="20" mode="indeterminate"></mat-progress-spinner>
              } @else {
                Entrar
              }
            </button>

            <div class="demo-hint">
              <mat-icon>info</mat-icon>
              <span>Sem conta? <a routerLink="/auth/register">Cadastre-se grátis</a></span>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-container {
      min-height: 100vh;
      display: flex;
    }

    .auth-left {
      flex: 1;
      background: var(--primary-gradient);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 40px;
      position: relative;
      overflow: hidden;
    }

    .auth-left::before {
      content: '';
      position: absolute;
      top: -50%;
      left: -50%;
      width: 200%;
      height: 200%;
      background: radial-gradient(circle, rgba(255,255,255,0.05) 0%, transparent 60%);
    }

    .auth-branding {
      text-align: center;
      color: white;
      z-index: 1;
    }

    .brand-icon {
      width: 80px;
      height: 80px;
      background: rgba(255,255,255,0.2);
      border-radius: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 24px;
      mat-icon { font-size: 40px; color: white; }
    }

    .auth-branding h1 {
      font-size: 36px;
      font-weight: 800;
      margin: 0 0 12px;
    }

    .auth-branding p {
      font-size: 16px;
      opacity: 0.85;
      margin-bottom: 40px;
    }

    .features {
      display: flex;
      flex-direction: column;
      gap: 16px;
      text-align: left;
    }

    .feature-item {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 14px;
      mat-icon { opacity: 0.9; font-size: 20px; }
    }

    .auth-right {
      width: 480px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--bg-primary);
      padding: 40px;
    }

    .auth-form-wrapper { width: 100%; max-width: 400px; }

    .auth-header {
      margin-bottom: 32px;
      h2 { font-size: 28px; font-weight: 700; color: var(--text-primary); margin: 0 0 8px; }
      p { color: var(--text-secondary); margin: 0; }
    }

    .auth-form { display: flex; flex-direction: column; gap: 8px; }

    .full-width { width: 100%; }

    .error-alert {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 16px;
      border-radius: 8px;
      background: rgba(244, 67, 54, 0.1);
      color: #F44336;
      font-size: 14px;
      mat-icon { font-size: 18px; }
    }

    .submit-btn {
      height: 52px;
      border-radius: 12px !important;
      font-size: 16px;
      font-weight: 600;
      margin-top: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }

    .demo-hint {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      font-size: 14px;
      color: var(--text-secondary);
      text-align: center;
      mat-icon { font-size: 16px; }
      a { color: var(--primary-color); text-decoration: none; font-weight: 500; }
    }

    @media (max-width: 768px) {
      .auth-left { display: none; }
      .auth-right { width: 100%; }
    }
  `],
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private notification = inject(NotificationService);
  private router = inject(Router);

  showPassword = signal(false);
  loading = signal(false);
  errorMessage = signal('');

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  features = [
    { icon: 'trending_up', text: 'Acompanhe receitas e despesas' },
    { icon: 'pie_chart', text: 'Gráficos financeiros detalhados' },
    { icon: 'flag', text: 'Defina e alcance suas metas' },
    { icon: 'notifications', text: 'Relatórios mensais completos' },
  ];

  onSubmit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading.set(true);
    this.errorMessage.set('');
    const { email, password } = this.form.value;
    const result = this.authService.login({ email: email!, password: password! });
    this.loading.set(false);
    if (result.success) {
      this.notification.success('Login realizado com sucesso!');
      this.router.navigate(['/dashboard']);
    } else {
      this.errorMessage.set(result.error || 'Erro ao fazer login.');
    }
  }
}
