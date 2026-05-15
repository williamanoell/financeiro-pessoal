import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatMenuModule } from '@angular/material/menu';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { GoalService } from '../../core/services/goal.service';
import { NotificationService } from '../../core/services/notification.service';
import { Goal } from '../../core/models/goal.model';
import { GoalFormComponent } from './components/goal-form.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { format, parseISO, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';

@Component({
  selector: 'app-goals',
  standalone: true,
  imports: [
    CommonModule, CurrencyPipe, ReactiveFormsModule,
    MatCardModule, MatButtonModule, MatIconModule, MatDialogModule,
    MatChipsModule, MatTooltipModule, MatProgressBarModule, MatMenuModule,
    MatFormFieldModule, MatInputModule,
  ],
  template: `
    <div class="goals-page">
      <div class="page-header">
        <div>
          <h1 class="page-title">Metas Financeiras</h1>
          <p class="page-subtitle">Defina e acompanhe seus objetivos financeiros</p>
        </div>
        <button mat-flat-button color="primary" (click)="openForm()" class="add-btn">
          <mat-icon>add</mat-icon> Nova Meta
        </button>
      </div>

      @if (goals().length === 0) {
        <div class="empty-page">
          <mat-icon>flag</mat-icon>
          <h2>Nenhuma meta criada ainda</h2>
          <p>Comece definindo seu primeiro objetivo financeiro!</p>
          <button mat-flat-button color="primary" (click)="openForm()">
            <mat-icon>add</mat-icon> Criar primeira meta
          </button>
        </div>
      } @else {
        <div class="goals-grid">
          @for (goal of goals(); track goal.id) {
            <mat-card class="goal-card" [class.completed]="goal.status === 'completed'">
              <div class="goal-card-header">
                <div class="goal-icon" [style.background]="goal.color + '20'" [style.color]="goal.color">
                  <mat-icon>{{ goal.icon }}</mat-icon>
                </div>
                <div class="goal-meta">
                  <div class="goal-status-badge" [class]="goal.status">
                    {{ statusLabel(goal.status) }}
                  </div>
                  <div class="goal-deadline">
                    <mat-icon>event</mat-icon>
                    {{ formatDeadline(goal.deadline) }}
                    @if (daysLeft(goal) > 0 && goal.status === 'active') {
                      <span class="days-left" [class.urgent]="daysLeft(goal) <= 30">
                        {{ daysLeft(goal) }}d
                      </span>
                    }
                  </div>
                </div>
                <button mat-icon-button [matMenuTriggerFor]="goalMenu">
                  <mat-icon>more_vert</mat-icon>
                </button>
                <mat-menu #goalMenu="matMenu">
                  <button mat-menu-item (click)="openForm(goal)">
                    <mat-icon>edit</mat-icon> Editar
                  </button>
                  @if (goal.status === 'active') {
                    <button mat-menu-item (click)="openContribute(goal)">
                      <mat-icon>add_circle</mat-icon> Contribuir
                    </button>
                    <button mat-menu-item (click)="markCompleted(goal)">
                      <mat-icon>check_circle</mat-icon> Marcar concluída
                    </button>
                  }
                  <button mat-menu-item (click)="deleteGoal(goal)" class="danger-item">
                    <mat-icon>delete_outline</mat-icon> Excluir
                  </button>
                </mat-menu>
              </div>

              <div class="goal-name">{{ goal.name }}</div>
              @if (goal.description) {
                <p class="goal-description">{{ goal.description }}</p>
              }

              <div class="goal-progress-section">
                <div class="progress-header">
                  <span class="current">{{ goal.currentAmount | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</span>
                  <span class="target">meta: {{ goal.targetAmount | currency:'BRL':'symbol':'1.0-0':'pt-BR' }}</span>
                </div>
                <mat-progress-bar
                  mode="determinate"
                  [value]="progress(goal)"
                  [color]="goal.status === 'completed' ? 'accent' : 'primary'">
                </mat-progress-bar>
                <div class="progress-footer">
                  <span class="pct">{{ progress(goal) }}% concluído</span>
                  <span class="remaining">
                    Faltam {{ (goal.targetAmount - goal.currentAmount) | currency:'BRL':'symbol':'1.0-0':'pt-BR' }}
                  </span>
                </div>
              </div>
            </mat-card>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .goals-page { animation: fadeIn 0.3s ease; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }

    .page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 28px; flex-wrap: wrap; gap: 16px; }
    .page-title { font-size: 28px; font-weight: 700; color: var(--text-primary); margin: 0 0 4px; }
    .page-subtitle { color: var(--text-secondary); margin: 0; font-size: 14px; }
    .add-btn { border-radius: 12px !important; gap: 4px; }

    .empty-page {
      display: flex; flex-direction: column; align-items: center;
      justify-content: center; padding: 80px 24px; color: var(--text-secondary); gap: 16px;
      mat-icon { font-size: 80px; opacity: 0.2; }
      h2 { margin: 0; font-size: 22px; color: var(--text-primary); }
      p { margin: 0; }
    }

    .goals-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 16px;
    }

    .goal-card {
      border-radius: 16px !important;
      border: 1px solid var(--border-color) !important;
      box-shadow: var(--card-shadow) !important;
      background: var(--card-bg) !important;
      padding: 20px !important;
      transition: transform 0.2s, box-shadow 0.2s;
    }

    .goal-card:hover { transform: translateY(-2px); box-shadow: var(--card-shadow-hover) !important; }
    .goal-card.completed { opacity: 0.8; }

    .goal-card-header { display: flex; align-items: flex-start; gap: 12px; margin-bottom: 16px; }

    .goal-icon {
      width: 44px; height: 44px; border-radius: 12px;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      mat-icon { font-size: 22px; }
    }

    .goal-meta { flex: 1; display: flex; flex-direction: column; gap: 4px; }

    .goal-status-badge {
      display: inline-flex; align-items: center; padding: 3px 10px;
      border-radius: 20px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; width: fit-content;
    }

    .goal-status-badge.active { background: rgba(9, 132, 227, 0.12); color: #0984E3; }
    .goal-status-badge.completed { background: rgba(0, 184, 148, 0.12); color: #00B894; }
    .goal-status-badge.cancelled { background: rgba(214, 48, 49, 0.12); color: #D63031; }

    .goal-deadline {
      display: flex; align-items: center; gap: 4px;
      font-size: 12px; color: var(--text-secondary);
      mat-icon { font-size: 14px; }
    }

    .days-left {
      padding: 2px 6px; border-radius: 4px;
      background: rgba(9, 132, 227, 0.1); color: #0984E3;
      font-size: 11px; font-weight: 700;
    }

    .days-left.urgent { background: rgba(214, 48, 49, 0.1); color: #D63031; }

    .goal-name { font-size: 16px; font-weight: 700; color: var(--text-primary); margin-bottom: 4px; }
    .goal-description { font-size: 13px; color: var(--text-secondary); margin: 0 0 16px; }

    .goal-progress-section { margin-top: 16px; }

    .progress-header {
      display: flex; justify-content: space-between; margin-bottom: 8px;
      .current { font-size: 18px; font-weight: 700; color: var(--text-primary); }
      .target { font-size: 12px; color: var(--text-secondary); align-self: flex-end; }
    }

    .progress-footer {
      display: flex; justify-content: space-between; margin-top: 6px;
      .pct { font-size: 12px; font-weight: 600; color: var(--primary-color); }
      .remaining { font-size: 12px; color: var(--text-secondary); }
    }

    .danger-item { color: var(--error-color) !important; }

    @media (max-width: 600px) {
      .goals-grid { grid-template-columns: 1fr; }
    }
  `],
})
export class GoalsComponent implements OnInit {
  private goalService = inject(GoalService);
  private notification = inject(NotificationService);
  private dialog = inject(MatDialog);

  goals = this.goalService.goals;

  ngOnInit(): void { this.goalService.loadGoals(); }

  openForm(goal?: Goal): void {
    const dialogRef = this.dialog.open(GoalFormComponent, {
      data: { goal },
      width: '500px',
      panelClass: 'custom-dialog',
    });
    dialogRef.afterClosed().subscribe((result) => {
      if (result) this.goalService.loadGoals();
    });
  }

  openContribute(goal: Goal): void {
    const amount = window.prompt(`Contribuir para "${goal.name}"\nValor atual: R$ ${goal.currentAmount.toFixed(2)}\n\nDigite o valor a contribuir:`);
    if (amount === null) return;
    const val = parseFloat(amount.replace(',', '.'));
    if (isNaN(val) || val <= 0) { this.notification.error('Valor inválido'); return; }
    this.goalService.contribute(goal.id, val);
    this.notification.success(`R$ ${val.toFixed(2)} adicionados à meta!`);
  }

  markCompleted(goal: Goal): void {
    this.goalService.update(goal.id, { status: 'completed' });
    this.notification.success('Meta marcada como concluída!');
  }

  deleteGoal(goal: Goal): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Excluir Meta',
        message: `Tem certeza que deseja excluir "${goal.name}"?`,
        confirmText: 'Excluir',
        danger: true,
      },
    });
    dialogRef.afterClosed().subscribe((confirmed) => {
      if (confirmed) {
        this.goalService.delete(goal.id);
        this.notification.success('Meta excluída!');
      }
    });
  }

  progress(goal: Goal): number {
    return Math.min(Math.round((goal.currentAmount / goal.targetAmount) * 100), 100);
  }

  statusLabel(status: string): string {
    const labels: Record<string, string> = { active: 'Ativa', completed: 'Concluída', cancelled: 'Cancelada' };
    return labels[status] || status;
  }

  formatDeadline(deadline: any): string {
    try {
      const d = typeof deadline === 'string' ? parseISO(deadline) : new Date(deadline);
      return format(d, "dd 'de' MMM 'de' yyyy", { locale: ptBR });
    } catch { return ''; }
  }

  daysLeft(goal: Goal): number {
    try {
      const d = typeof goal.deadline === 'string' ? parseISO(goal.deadline) : new Date(goal.deadline);
      return Math.max(0, differenceInDays(d, new Date()));
    } catch { return 0; }
  }
}
