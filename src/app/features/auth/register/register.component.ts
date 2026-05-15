import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators, AbstractControl } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Router } from '@angular/router';

function passwordMatchValidator(control: AbstractControl) {
  const password = control.get('password');
  const confirm = control.get('confirmPassword');
  if (password && confirm && password.value !== confirm.value) {
    confirm.setErrors({ mismatch: true });
  } else {
    confirm?.setErrors(null);
  }
  return null;
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    CommonModule, RouterLink, ReactiveFormsModule,
    MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule,
    MatIconModule, MatProgressSpinnerModule,
  ],
  template: `
    <div class="auth-container">
      <div class="auth-left">
        <div class="auth-branding">
          <div class="brand-icon">
            <mat-icon>account_balance_wallet</mat-icon>
          </div>
          <h1>FinançasPro</h1>
          <p>Comece agora e tenha controle total das suas finanças</p>
          <div class="steps">
            @for (step of steps; track step.num) {
              <div class="step-item">
                <div class="step-num">{{ step.num }}</div>
                <span>{{ step.text }}</span>
              </div>
            }
          </div>
        </div>
      </div>

      <div class="auth-right">
        <div class="auth-form-wrapper">
          <div class="auth-header">
            <h2>Crie sua conta</h2>
            <p>Gratuito e sem complicações</p>
          </div>

          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="auth-form">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Nome completo</mat-label>
              <input matInput formControlName="name" placeholder="Seu nome" autocomplete="name">
              @if (form.get('name')?.hasError('required') && form.get('name')?.touched) {
                <mat-error>Nome é obrigatório</mat-error>
              }
              @if (form.get('name')?.hasError('minlength') && form.get('name')?.touched) {
                <mat-error>Nome deve ter pelo menos 3 caracteres</mat-error>
              }
            </mat-form-field>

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
              <input matInput formControlName="password" [type]="showPass() ? 'text' : 'password'" placeholder="Mínimo 6 caracteres" autocomplete="new-password">
              <button mat-icon-button matSuffix type="button" (click)="showPass.set(!showPass())">
                <mat-icon>{{ showPass() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              @if (form.get('password')?.hasError('required') && form.get('password')?.touched) {
                <mat-error>Senha é obrigatória</mat-error>
              }
              @if (form.get('password')?.hasError('minlength') && form.get('password')?.touched) {
                <mat-error>Senha deve ter pelo menos 6 caracteres</mat-error>
              }
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Confirmar senha</mat-label>
              <input matInput formControlName="confirmPassword" [type]="showPass() ? 'text' : 'password'" placeholder="Repita a senha" autocomplete="new-password">
              @if (form.get('confirmPassword')?.hasError('mismatch') && form.get('confirmPassword')?.touched) {
                <mat-error>As senhas não coincidem</mat-error>
              }
            </mat-form-field>

            @if (errorMessage()) {
              <div class="error-alert">
                <mat-icon>error_outline</mat-icon>
                <span>{{ errorMessage() }}</span>
              </div>
            }

            <button mat-flat-button color="primary" class="submit-btn" type="submit" [disabled]="loading()">
              @if (loading()) {
                <mat-progress-spinner diameter="20" mode="indeterminate"></mat-progress-spinner>
              } @else {
                Criar conta gratuita
              }
            </button>

            <div class="login-link">
              Já tem uma conta? <a routerLink="/auth/login">Entrar</a>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-container { min-height: 100vh; display: flex; }

    .auth-left {
      flex: 1;
      background: var(--primary-gradient);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 40px;
    }

    .auth-branding { text-align: center; color: white; }

    .brand-icon {
      width: 80px; height: 80px;
      background: rgba(255,255,255,0.2);
      border-radius: 24px;
      display: flex; align-items: center; justify-content: center;
      margin: 0 auto 24px;
      mat-icon { font-size: 40px; color: white; }
    }

    .auth-branding h1 { font-size: 36px; font-weight: 800; margin: 0 0 12px; }
    .auth-branding p { font-size: 16px; opacity: 0.85; margin-bottom: 40px; }

    .steps { display: flex; flex-direction: column; gap: 16px; text-align: left; }

    .step-item {
      display: flex; align-items: center; gap: 16px; font-size: 14px;
    }

    .step-num {
      width: 32px; height: 32px; border-radius: 50%;
      background: rgba(255,255,255,0.25);
      display: flex; align-items: center; justify-content: center;
      font-weight: 700; font-size: 14px; flex-shrink: 0;
    }

    .auth-right {
      width: 480px;
      display: flex; align-items: center; justify-content: center;
      background: var(--bg-primary); padding: 40px;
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
      display: flex; align-items: center; gap: 8px;
      padding: 12px 16px; border-radius: 8px;
      background: rgba(244, 67, 54, 0.1); color: #F44336; font-size: 14px;
      mat-icon { font-size: 18px; }
    }

    .submit-btn {
      height: 52px; border-radius: 12px !important;
      font-size: 16px; font-weight: 600; margin-top: 8px;
      display: flex; align-items: center; justify-content: center; gap: 8px;
    }

    .login-link {
      text-align: center; font-size: 14px; color: var(--text-secondary);
      a { color: var(--primary-color); text-decoration: none; font-weight: 500; }
    }

    @media (max-width: 768px) {
      .auth-left { display: none; }
      .auth-right { width: 100%; }
    }
  `],
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private notification = inject(NotificationService);
  private router = inject(Router);

  showPass = signal(false);
  loading = signal(false);
  errorMessage = signal('');

  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', Validators.required],
  }, { validators: passwordMatchValidator });

  steps = [
    { num: '1', text: 'Crie sua conta gratuitamente' },
    { num: '2', text: 'Cadastre suas receitas e despesas' },
    { num: '3', text: 'Acompanhe seus gráficos financeiros' },
    { num: '4', text: 'Alcance suas metas com disciplina' },
  ];

  onSubmit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading.set(true);
    this.errorMessage.set('');
    const { name, email, password } = this.form.value;
    const result = this.authService.register({ name: name!, email: email!, password: password! });
    this.loading.set(false);
    if (result.success) {
      this.notification.success('Conta criada com sucesso! Bem-vindo(a)!');
      this.router.navigate(['/dashboard']);
    } else {
      this.errorMessage.set(result.error || 'Erro ao criar conta.');
    }
  }
}
