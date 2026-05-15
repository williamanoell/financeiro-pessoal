import { Component, inject, computed, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartData, ChartOptions, registerables } from 'chart.js';
import { TransactionService } from '../../core/services/transaction.service';
import { AuthService } from '../../core/services/auth.service';
import { GoalService } from '../../core/services/goal.service';
import { CategoryService } from '../../core/services/category.service';
import { SeedService } from '../../core/services/seed.service';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule, RouterLink, CurrencyPipe,
    MatCardModule, MatIconModule, MatButtonModule, MatDividerModule,
    MatProgressBarModule, MatChipsModule, BaseChartDirective,
  ],
  template: `
    <div class="dashboard">
      <div class="page-header">
        <div>
          <h1 class="page-title">Dashboard</h1>
          <p class="page-subtitle">{{ greeting() }}, {{ firstName() }}! Aqui está seu resumo financeiro.</p>
        </div>
        <div class="header-actions">
          <button mat-flat-button color="primary" routerLink="/transactions" class="add-btn">
            <mat-icon>add</mat-icon> Nova Transação
          </button>
        </div>
      </div>

      <!-- Summary Cards -->
      <div class="summary-grid">
        @for (card of summaryCards(); track card.label) {
          <div class="summary-card" [class]="'card-' + card.variant">
            <div class="card-icon">
              <mat-icon>{{ card.icon }}</mat-icon>
            </div>
            <div class="card-content">
              <span class="card-label">{{ card.label }}</span>
              <span class="card-value">{{ card.value | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</span>
              @if (card.subtitle) {
                <span class="card-subtitle">{{ card.subtitle }}</span>
              }
            </div>
          </div>
        }
      </div>

      <div class="charts-grid">
        <!-- Expense by Category Chart -->
        <mat-card class="chart-card">
          <mat-card-header>
            <mat-card-title>Despesas por Categoria</mat-card-title>
            <mat-card-subtitle>{{ currentMonth() }}</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            @if (expenseByCategory().length > 0) {
              <div class="chart-container">
                <canvas baseChart
                  [data]="doughnutChartData()"
                  [options]="doughnutOptions"
                  type="doughnut">
                </canvas>
              </div>
              <div class="category-legend">
                @for (item of expenseByCategory().slice(0, 5); track item.name) {
                  <div class="legend-item">
                    <div class="legend-dot" [style.background]="item.color"></div>
                    <span class="legend-label">{{ item.name }}</span>
                    <span class="legend-value">{{ item.value | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</span>
                  </div>
                }
              </div>
            } @else {
              <div class="empty-chart">
                <mat-icon>pie_chart</mat-icon>
                <p>Sem despesas no período</p>
              </div>
            }
          </mat-card-content>
        </mat-card>

        <!-- Monthly Evolution Chart -->
        <mat-card class="chart-card">
          <mat-card-header>
            <mat-card-title>Evolução Mensal</mat-card-title>
            <mat-card-subtitle>Últimos 6 meses</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            <div class="chart-container">
              <canvas baseChart
                [data]="barChartData()"
                [options]="barOptions"
                type="bar">
              </canvas>
            </div>
          </mat-card-content>
        </mat-card>
      </div>

      <div class="bottom-grid">
        <!-- Recent Transactions -->
        <mat-card class="transactions-card">
          <mat-card-header>
            <mat-card-title>Últimas Transações</mat-card-title>
            <a mat-button color="primary" routerLink="/transactions">Ver todas</a>
          </mat-card-header>
          <mat-card-content>
            @if (recentTransactions().length > 0) {
              <div class="transactions-list">
                @for (tx of recentTransactions(); track tx.id) {
                  <div class="transaction-item">
                    <div class="tx-icon" [style.background]="tx.categoryColor + '20'" [style.color]="tx.categoryColor">
                      <mat-icon>{{ tx.categoryIcon }}</mat-icon>
                    </div>
                    <div class="tx-info">
                      <span class="tx-desc">{{ tx.description }}</span>
                      <span class="tx-category">{{ tx.categoryName }} · {{ formatDate(tx.date) }}</span>
                    </div>
                    <span class="tx-amount" [class.income]="tx.type === 'income'" [class.expense]="tx.type === 'expense'">
                      {{ tx.type === 'income' ? '+' : '-' }}{{ tx.amount | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
                    </span>
                  </div>
                }
              </div>
            } @else {
              <div class="empty-state">
                <mat-icon>receipt_long</mat-icon>
                <p>Nenhuma transação este mês</p>
                <button mat-stroked-button color="primary" routerLink="/transactions">Adicionar transação</button>
              </div>
            }
          </mat-card-content>
        </mat-card>

        <!-- Goals -->
        <mat-card class="goals-card">
          <mat-card-header>
            <mat-card-title>Metas Financeiras</mat-card-title>
            <a mat-button color="primary" routerLink="/goals">Ver todas</a>
          </mat-card-header>
          <mat-card-content>
            @if (activeGoals().length > 0) {
              <div class="goals-list">
                @for (goal of activeGoals(); track goal.id) {
                  <div class="goal-item">
                    <div class="goal-header">
                      <div class="goal-icon" [style.background]="goal.color + '20'" [style.color]="goal.color">
                        <mat-icon>{{ goal.icon }}</mat-icon>
                      </div>
                      <div class="goal-info">
                        <span class="goal-name">{{ goal.name }}</span>
                        <span class="goal-values">
                          {{ goal.currentAmount | currency:'BRL':'symbol':'1.0-0':'pt-BR' }} /
                          {{ goal.targetAmount | currency:'BRL':'symbol':'1.0-0':'pt-BR' }}
                        </span>
                      </div>
                      <span class="goal-pct">{{ goalProgress(goal) }}%</span>
                    </div>
                    <mat-progress-bar
                      mode="determinate"
                      [value]="goalProgress(goal)"
                      [color]="goalProgress(goal) >= 100 ? 'accent' : 'primary'">
                    </mat-progress-bar>
                  </div>
                }
              </div>
            } @else {
              <div class="empty-state">
                <mat-icon>flag</mat-icon>
                <p>Nenhuma meta ativa</p>
                <button mat-stroked-button color="primary" routerLink="/goals">Criar meta</button>
              </div>
            }
          </mat-card-content>
        </mat-card>
      </div>
    </div>
  `,
  styles: [`
    .dashboard { animation: fadeIn 0.3s ease; }

    @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }

    .page-header {
      display: flex; align-items: flex-start; justify-content: space-between;
      margin-bottom: 28px; flex-wrap: wrap; gap: 16px;
    }

    .page-title { font-size: 28px; font-weight: 700; color: var(--text-primary); margin: 0 0 4px; }
    .page-subtitle { color: var(--text-secondary); margin: 0; font-size: 14px; }

    .add-btn { border-radius: 12px !important; gap: 4px; }

    .summary-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      margin-bottom: 24px;
    }

    .summary-card {
      border-radius: 16px;
      padding: 20px;
      display: flex;
      align-items: center;
      gap: 16px;
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      box-shadow: var(--card-shadow);
      transition: transform 0.2s, box-shadow 0.2s;
    }

    .summary-card:hover { transform: translateY(-2px); box-shadow: var(--card-shadow-hover); }

    .card-icon {
      width: 52px; height: 52px; border-radius: 14px;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }

    .card-balance .card-icon { background: rgba(108, 92, 231, 0.12); color: #6C5CE7; }
    .card-income .card-icon { background: rgba(0, 184, 148, 0.12); color: #00B894; }
    .card-expense .card-icon { background: rgba(214, 48, 49, 0.12); color: #D63031; }
    .card-savings .card-icon { background: rgba(9, 132, 227, 0.12); color: #0984E3; }

    .card-content { display: flex; flex-direction: column; min-width: 0; }
    .card-label { font-size: 12px; color: var(--text-secondary); font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px; }
    .card-value { font-size: 22px; font-weight: 700; color: var(--text-primary); line-height: 1.3; }
    .card-subtitle { font-size: 12px; color: var(--text-secondary); margin-top: 2px; }

    .charts-grid {
      display: grid;
      grid-template-columns: 1fr 1.5fr;
      gap: 16px;
      margin-bottom: 24px;
    }

    .chart-card, .transactions-card, .goals-card {
      border-radius: 16px !important;
      border: 1px solid var(--border-color) !important;
      box-shadow: var(--card-shadow) !important;
      background: var(--card-bg) !important;
    }

    mat-card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 20px 20px 0 !important;
    }

    mat-card-title { font-size: 16px !important; font-weight: 600 !important; color: var(--text-primary) !important; }
    mat-card-subtitle { color: var(--text-secondary) !important; font-size: 13px !important; }
    mat-card-content { padding: 16px 20px 20px !important; }

    .chart-container { height: 220px; position: relative; }

    .category-legend {
      display: flex; flex-direction: column; gap: 8px; margin-top: 16px;
    }

    .legend-item {
      display: flex; align-items: center; gap: 8px;
    }

    .legend-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
    .legend-label { flex: 1; font-size: 13px; color: var(--text-primary); }
    .legend-value { font-size: 13px; font-weight: 600; color: var(--text-primary); }

    .empty-chart {
      display: flex; flex-direction: column; align-items: center;
      justify-content: center; height: 200px; color: var(--text-secondary);
      mat-icon { font-size: 48px; opacity: 0.3; margin-bottom: 8px; }
      p { margin: 0; font-size: 14px; }
    }

    .bottom-grid {
      display: grid;
      grid-template-columns: 1.5fr 1fr;
      gap: 16px;
    }

    .transactions-list { display: flex; flex-direction: column; }

    .transaction-item {
      display: flex; align-items: center; gap: 12px;
      padding: 12px 0;
      border-bottom: 1px solid var(--border-color);
    }

    .transaction-item:last-child { border-bottom: none; }

    .tx-icon {
      width: 40px; height: 40px; border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      mat-icon { font-size: 20px; }
    }

    .tx-info { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .tx-desc { font-size: 14px; font-weight: 500; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .tx-category { font-size: 12px; color: var(--text-secondary); margin-top: 2px; }

    .tx-amount { font-size: 14px; font-weight: 700; flex-shrink: 0; }
    .tx-amount.income { color: #00B894; }
    .tx-amount.expense { color: #D63031; }

    .goals-list { display: flex; flex-direction: column; gap: 16px; }

    .goal-item { display: flex; flex-direction: column; gap: 8px; }

    .goal-header { display: flex; align-items: center; gap: 12px; }

    .goal-icon {
      width: 36px; height: 36px; border-radius: 10px;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      mat-icon { font-size: 18px; }
    }

    .goal-info { flex: 1; display: flex; flex-direction: column; }
    .goal-name { font-size: 14px; font-weight: 500; color: var(--text-primary); }
    .goal-values { font-size: 12px; color: var(--text-secondary); }
    .goal-pct { font-size: 13px; font-weight: 700; color: var(--primary-color); }

    .empty-state {
      display: flex; flex-direction: column; align-items: center;
      justify-content: center; padding: 32px; color: var(--text-secondary);
      gap: 12px;
      mat-icon { font-size: 48px; opacity: 0.3; }
      p { margin: 0; font-size: 14px; }
    }

    @media (max-width: 1200px) {
      .summary-grid { grid-template-columns: repeat(2, 1fr); }
    }

    @media (max-width: 900px) {
      .charts-grid { grid-template-columns: 1fr; }
      .bottom-grid { grid-template-columns: 1fr; }
    }

    @media (max-width: 600px) {
      .summary-grid { grid-template-columns: 1fr 1fr; }
      .page-header { flex-direction: column; }
    }
  `],
})
export class DashboardComponent implements OnInit {
  private transactionService = inject(TransactionService);
  private authService = inject(AuthService);
  private goalService = inject(GoalService);
  private categoryService = inject(CategoryService);
  private seedService = inject(SeedService);

  currentUser = this.authService.currentUser;

  firstName = computed(() => this.currentUser()?.name?.split(' ')[0] || '');

  greeting = computed(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Bom dia';
    if (h < 18) return 'Boa tarde';
    return 'Boa noite';
  });

  currentMonth = computed(() => {
    return new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  });

  summary = this.transactionService.summary;

  summaryCards = computed(() => [
    {
      label: 'Saldo Total',
      value: this.summary().balance,
      icon: 'account_balance_wallet',
      variant: 'balance',
      subtitle: `${Math.abs(this.summary().savings).toFixed(1)}% de economia`,
    },
    {
      label: 'Total Receitas',
      value: this.summary().totalIncome,
      icon: 'trending_up',
      variant: 'income',
      subtitle: 'Este mês',
    },
    {
      label: 'Total Despesas',
      value: this.summary().totalExpense,
      icon: 'trending_down',
      variant: 'expense',
      subtitle: 'Este mês',
    },
    {
      label: 'Economia',
      value: Math.max(0, this.summary().balance),
      icon: 'savings',
      variant: 'savings',
      subtitle: this.summary().savings > 0 ? `${this.summary().savings.toFixed(1)}% da receita` : 'Sem economia',
    },
  ]);

  recentTransactions = computed(() =>
    this.transactionService.filteredTransactions().slice(0, 6)
  );

  activeGoals = computed(() =>
    this.goalService.goals().filter((g) => g.status === 'active').slice(0, 4)
  );

  expenseByCategory = computed(() => this.transactionService.getExpenseByCategory());

  doughnutChartData = computed<ChartData<'doughnut'>>(() => {
    const data = this.expenseByCategory();
    return {
      labels: data.map((d) => d.name),
      datasets: [{
        data: data.map((d) => d.value),
        backgroundColor: data.map((d) => d.color),
        borderWidth: 2,
        borderColor: 'transparent',
        hoverBorderColor: 'white',
        hoverOffset: 4,
      }],
    };
  });

  barChartData = computed<ChartData<'bar'>>(() => {
    const evolution = this.transactionService.getMonthlyEvolution(6);
    return {
      labels: evolution.map((e) => e.month),
      datasets: [
        {
          label: 'Receitas',
          data: evolution.map((e) => e.income),
          backgroundColor: 'rgba(0, 184, 148, 0.8)',
          borderRadius: 6,
          borderSkipped: false,
        },
        {
          label: 'Despesas',
          data: evolution.map((e) => e.expense),
          backgroundColor: 'rgba(214, 48, 49, 0.8)',
          borderRadius: 6,
          borderSkipped: false,
        },
      ],
    };
  });

  doughnutOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => ` R$ ${(+(ctx.raw ?? 0)).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
        },
      },
    },
    cutout: '70%',
  };

  barOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: { usePointStyle: true, padding: 16, font: { size: 12 } },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => ` R$ ${(+(ctx.raw ?? 0)).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
        },
      },
    },
    scales: {
      x: { grid: { display: false }, border: { display: false } },
      y: {
        grid: { color: 'rgba(128,128,128,0.1)' },
        border: { display: false },
        ticks: { callback: (v) => `R$ ${(+v).toLocaleString('pt-BR')}` },
      },
    },
  };

  ngOnInit(): void {
    this.categoryService.loadCategories();
    this.transactionService.loadTransactions();
    this.goalService.loadGoals();
    this.seedService.seedIfNeeded();
  }

  goalProgress(goal: any): number {
    return Math.min(Math.round((goal.currentAmount / goal.targetAmount) * 100), 100);
  }

  formatDate(date: any): string {
    try {
      const d = typeof date === 'string' ? parseISO(date) : new Date(date);
      return format(d, "dd 'de' MMM", { locale: ptBR });
    } catch { return ''; }
  }
}
