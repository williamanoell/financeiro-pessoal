import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { TransactionService } from '../../core/services/transaction.service';
import { CategoryService } from '../../core/services/category.service';
import { NotificationService } from '../../core/services/notification.service';
import { Transaction } from '../../core/models/transaction.model';
import { TransactionFormComponent } from './components/transaction-form.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { startOfMonth, endOfMonth } from 'date-fns';

@Component({
  selector: 'app-transactions',
  standalone: true,
  imports: [
    CommonModule, CurrencyPipe, ReactiveFormsModule,
    MatCardModule, MatButtonModule, MatIconModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatDatepickerModule, MatNativeDateModule,
    MatDialogModule, MatChipsModule, MatTooltipModule, MatMenuModule,
    MatDividerModule, MatProgressBarModule,
  ],
  template: `
    <div class="transactions-page">
      <div class="page-header">
        <div>
          <h1 class="page-title">Transações</h1>
          <p class="page-subtitle">Gerencie todas as suas movimentações financeiras</p>
        </div>
        <button mat-flat-button color="primary" (click)="openForm()" class="add-btn">
          <mat-icon>add</mat-icon> Nova Transação
        </button>
      </div>

      <!-- Summary Bar -->
      <div class="summary-bar">
        <div class="sum-item income">
          <mat-icon>trending_up</mat-icon>
          <div>
            <span class="sum-label">Receitas</span>
            <span class="sum-value">{{ summary().totalIncome | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</span>
          </div>
        </div>
        <div class="sum-divider"></div>
        <div class="sum-item expense">
          <mat-icon>trending_down</mat-icon>
          <div>
            <span class="sum-label">Despesas</span>
            <span class="sum-value">{{ summary().totalExpense | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</span>
          </div>
        </div>
        <div class="sum-divider"></div>
        <div class="sum-item" [class.positive]="summary().balance >= 0" [class.negative]="summary().balance < 0">
          <mat-icon>account_balance_wallet</mat-icon>
          <div>
            <span class="sum-label">Saldo</span>
            <span class="sum-value">{{ summary().balance | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</span>
          </div>
        </div>
      </div>

      <!-- Filters -->
      <mat-card class="filters-card">
        <form [formGroup]="filterForm" class="filters-form">
          <mat-form-field appearance="outline" class="filter-field search-field">
            <mat-label>Buscar</mat-label>
            <input matInput formControlName="search" placeholder="Descrição...">
            <mat-icon matSuffix>search</mat-icon>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>Tipo</mat-label>
            <mat-select formControlName="type">
              <mat-option value="all">Todos</mat-option>
              <mat-option value="income">Receitas</mat-option>
              <mat-option value="expense">Despesas</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>Categoria</mat-label>
            <mat-select formControlName="categoryId">
              <mat-option value="">Todas</mat-option>
              @for (cat of categories(); track cat.id) {
                <mat-option [value]="cat.id">{{ cat.name }}</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>Data início</mat-label>
            <input matInput [matDatepicker]="startPicker" formControlName="startDate" placeholder="dd/mm/aaaa">
            <mat-datepicker-toggle matIconSuffix [for]="startPicker"></mat-datepicker-toggle>
            <mat-datepicker #startPicker></mat-datepicker>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>Data fim</mat-label>
            <input matInput [matDatepicker]="endPicker" formControlName="endDate" placeholder="dd/mm/aaaa">
            <mat-datepicker-toggle matIconSuffix [for]="endPicker"></mat-datepicker-toggle>
            <mat-datepicker #endPicker></mat-datepicker>
          </mat-form-field>

          <button mat-stroked-button type="button" (click)="resetFilters()" class="reset-btn">
            <mat-icon>refresh</mat-icon> Limpar
          </button>
        </form>
      </mat-card>

      <!-- Transactions List -->
      <mat-card class="list-card">
        <div class="list-header">
          <span class="results-count">{{ transactions().length }} transações</span>
          <div class="view-actions">
            <mat-chip-listbox>
              <mat-chip-option [selected]="groupBy() === 'none'" (click)="groupBy.set('none')">Lista</mat-chip-option>
              <mat-chip-option [selected]="groupBy() === 'date'" (click)="groupBy.set('date')">Por Data</mat-chip-option>
            </mat-chip-listbox>
          </div>
        </div>

        @if (transactions().length === 0) {
          <div class="empty-state">
            <mat-icon>receipt_long</mat-icon>
            <h3>Nenhuma transação encontrada</h3>
            <p>Adicione sua primeira transação ou ajuste os filtros.</p>
            <button mat-flat-button color="primary" (click)="openForm()">
              <mat-icon>add</mat-icon> Adicionar Transação
            </button>
          </div>
        } @else {
          @if (groupBy() === 'date') {
            @for (group of groupedTransactions(); track group.date) {
              <div class="date-group">
                <div class="group-header">
                  <span class="group-date">{{ group.date }}</span>
                  <span class="group-total" [class.positive]="group.total >= 0" [class.negative]="group.total < 0">
                    {{ group.total | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
                  </span>
                </div>
                @for (tx of group.transactions; track tx.id) {
                  <ng-container *ngTemplateOutlet="txRow; context: { tx: tx }"></ng-container>
                }
              </div>
            }
          } @else {
            @for (tx of transactions(); track tx.id) {
              <ng-container *ngTemplateOutlet="txRow; context: { tx: tx }"></ng-container>
            }
          }
        }
      </mat-card>
    </div>

    <ng-template #txRow let-tx="tx">
      <div class="transaction-row" [class.income-row]="tx.type === 'income'" [class.expense-row]="tx.type === 'expense'">
        <div class="tx-type-bar"></div>
        <div class="tx-icon" [style.background]="tx.categoryColor + '20'" [style.color]="tx.categoryColor">
          <mat-icon>{{ tx.categoryIcon }}</mat-icon>
        </div>
        <div class="tx-details">
          <span class="tx-desc">{{ tx.description }}</span>
          <div class="tx-meta">
            <span class="tx-category">
              <mat-icon class="meta-icon">category</mat-icon>{{ tx.categoryName }}
            </span>
            <span class="tx-date">
              <mat-icon class="meta-icon">event</mat-icon>{{ formatDate(tx.date) }}
            </span>
            @if (tx.notes) {
              <span class="tx-notes">
                <mat-icon class="meta-icon">notes</mat-icon>{{ tx.notes }}
              </span>
            }
          </div>
        </div>
        <div class="tx-right">
          <span class="tx-amount" [class.income]="tx.type === 'income'" [class.expense]="tx.type === 'expense'">
            {{ tx.type === 'income' ? '+' : '-' }}{{ tx.amount | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
          </span>
          <div class="tx-actions">
            <button mat-icon-button (click)="openForm(tx)" matTooltip="Editar">
              <mat-icon>edit</mat-icon>
            </button>
            <button mat-icon-button (click)="deleteTransaction(tx)" matTooltip="Excluir" class="delete-btn">
              <mat-icon>delete_outline</mat-icon>
            </button>
          </div>
        </div>
      </div>
    </ng-template>
  `,
  styles: [`
    .transactions-page { animation: fadeIn 0.3s ease; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }

    .page-header {
      display: flex; align-items: flex-start; justify-content: space-between;
      margin-bottom: 24px; flex-wrap: wrap; gap: 16px;
    }

    .page-title { font-size: 28px; font-weight: 700; color: var(--text-primary); margin: 0 0 4px; }
    .page-subtitle { color: var(--text-secondary); margin: 0; font-size: 14px; }
    .add-btn { border-radius: 12px !important; gap: 4px; }

    .summary-bar {
      display: flex; align-items: center;
      background: var(--card-bg); border: 1px solid var(--border-color);
      border-radius: 16px; padding: 16px 24px; margin-bottom: 16px;
      box-shadow: var(--card-shadow); gap: 0;
    }

    .sum-item {
      flex: 1; display: flex; align-items: center; gap: 12px;
      mat-icon { font-size: 24px; }
    }

    .sum-item.income { mat-icon, .sum-value { color: #00B894; } }
    .sum-item.expense { mat-icon, .sum-value { color: #D63031; } }
    .sum-item.positive { mat-icon, .sum-value { color: #6C5CE7; } }
    .sum-item.negative { mat-icon, .sum-value { color: #D63031; } }

    .sum-label { display: block; font-size: 12px; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; }
    .sum-value { display: block; font-size: 18px; font-weight: 700; color: var(--text-primary); }

    .sum-divider { width: 1px; background: var(--border-color); height: 40px; margin: 0 24px; }

    .filters-card {
      border-radius: 16px !important; border: 1px solid var(--border-color) !important;
      box-shadow: var(--card-shadow) !important; background: var(--card-bg) !important;
      margin-bottom: 16px; padding: 16px !important;
    }

    .filters-form {
      display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-start;
    }

    .filter-field { min-width: 160px; flex: 1; }
    .search-field { min-width: 220px; flex: 2; }

    .reset-btn { height: 56px; border-radius: 8px !important; gap: 4px; flex-shrink: 0; }

    .list-card {
      border-radius: 16px !important; border: 1px solid var(--border-color) !important;
      box-shadow: var(--card-shadow) !important; background: var(--card-bg) !important;
      overflow: hidden; padding: 0 !important;
    }

    .list-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 16px 20px; border-bottom: 1px solid var(--border-color);
    }

    .results-count { font-size: 14px; color: var(--text-secondary); }

    .empty-state {
      display: flex; flex-direction: column; align-items: center;
      padding: 64px 24px; color: var(--text-secondary); gap: 12px;
      mat-icon { font-size: 64px; opacity: 0.2; }
      h3 { margin: 0; color: var(--text-primary); font-size: 18px; }
      p { margin: 0; font-size: 14px; }
    }

    .transaction-row {
      display: flex; align-items: center; gap: 12px;
      padding: 14px 20px; border-bottom: 1px solid var(--border-color);
      position: relative; transition: background 0.15s;
    }

    .transaction-row:last-child { border-bottom: none; }
    .transaction-row:hover { background: var(--card-hover); }

    .tx-type-bar {
      position: absolute; left: 0; top: 0; bottom: 0;
      width: 3px; border-radius: 2px;
    }

    .income-row .tx-type-bar { background: #00B894; }
    .expense-row .tx-type-bar { background: #D63031; }

    .tx-icon {
      width: 40px; height: 40px; border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      mat-icon { font-size: 20px; }
    }

    .tx-details { flex: 1; min-width: 0; }
    .tx-desc { font-size: 14px; font-weight: 600; color: var(--text-primary); display: block; }

    .tx-meta {
      display: flex; flex-wrap: wrap; gap: 12px; margin-top: 4px;
    }

    .tx-category, .tx-date, .tx-notes {
      display: flex; align-items: center; gap: 4px;
      font-size: 12px; color: var(--text-secondary);
    }

    .meta-icon { font-size: 14px !important; }

    .tx-right {
      display: flex; flex-direction: column; align-items: flex-end; gap: 4px; flex-shrink: 0;
    }

    .tx-amount { font-size: 15px; font-weight: 700; }
    .tx-amount.income { color: #00B894; }
    .tx-amount.expense { color: #D63031; }

    .tx-actions { display: flex; gap: 0; opacity: 0; transition: opacity 0.2s; }
    .transaction-row:hover .tx-actions { opacity: 1; }

    .delete-btn { color: var(--error-color) !important; }

    .date-group { }

    .group-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 10px 20px; background: var(--bg-secondary);
      font-size: 13px; font-weight: 600; color: var(--text-secondary);
      sticky: top 0;
    }

    .group-total.positive { color: #00B894; }
    .group-total.negative { color: #D63031; }

    @media (max-width: 768px) {
      .summary-bar { flex-direction: column; gap: 16px; }
      .sum-divider { width: 100%; height: 1px; margin: 0; }
      .filters-form { flex-direction: column; }
      .filter-field, .search-field { min-width: unset; width: 100%; }
      .tx-actions { opacity: 1; }
    }
  `],
})
export class TransactionsComponent implements OnInit {
  private transactionService = inject(TransactionService);
  private categoryService = inject(CategoryService);
  private notification = inject(NotificationService);
  private dialog = inject(MatDialog);
  private fb = inject(FormBuilder);

  groupBy = signal<'none' | 'date'>('none');
  categories = this.categoryService.categories;
  transactions = this.transactionService.filteredTransactions;
  summary = this.transactionService.summary;

  filterForm = this.fb.group({
    search: [''],
    type: ['all'],
    categoryId: [''],
    startDate: [startOfMonth(new Date())],
    endDate: [endOfMonth(new Date())],
  });

  groupedTransactions = computed(() => {
    const txs = this.transactions();
    const groups: Record<string, { date: string; transactions: Transaction[]; total: number }> = {};
    for (const tx of txs) {
      const key = format(new Date(tx.date), 'dd/MM/yyyy');
      if (!groups[key]) groups[key] = { date: key, transactions: [], total: 0 };
      groups[key].transactions.push(tx);
      groups[key].total += tx.type === 'income' ? tx.amount : -tx.amount;
    }
    return Object.values(groups);
  });

  ngOnInit(): void {
    this.categoryService.loadCategories();
    this.transactionService.loadTransactions();

    this.filterForm.get('search')?.valueChanges.pipe(
      debounceTime(300), distinctUntilChanged()
    ).subscribe((v) => this.transactionService.setFilters({ search: v || '' }));

    this.filterForm.get('type')?.valueChanges.subscribe((v) =>
      this.transactionService.setFilters({ type: (v || 'all') as any })
    );

    this.filterForm.get('categoryId')?.valueChanges.subscribe((v) =>
      this.transactionService.setFilters({ categoryId: v || undefined })
    );

    this.filterForm.get('startDate')?.valueChanges.subscribe((v) =>
      this.transactionService.setFilters({ startDate: v })
    );

    this.filterForm.get('endDate')?.valueChanges.subscribe((v) =>
      this.transactionService.setFilters({ endDate: v })
    );
  }

  openForm(transaction?: Transaction): void {
    const dialogRef = this.dialog.open(TransactionFormComponent, {
      data: { transaction },
      width: '540px',
      maxHeight: '90vh',
      panelClass: 'custom-dialog',
    });
    dialogRef.afterClosed().subscribe((result) => {
      if (result) this.transactionService.loadTransactions();
    });
  }

  deleteTransaction(tx: Transaction): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Excluir Transação',
        message: `Tem certeza que deseja excluir "${tx.description}"?`,
        confirmText: 'Excluir',
        danger: true,
      },
    });
    dialogRef.afterClosed().subscribe((confirmed) => {
      if (confirmed) {
        this.transactionService.delete(tx.id);
        this.notification.success('Transação excluída!');
      }
    });
  }

  resetFilters(): void {
    this.transactionService.resetFilters();
    this.filterForm.reset({
      search: '',
      type: 'all',
      categoryId: '',
      startDate: startOfMonth(new Date()),
      endDate: endOfMonth(new Date()),
    });
  }

  formatDate(date: any): string {
    try {
      const d = typeof date === 'string' ? parseISO(date) : new Date(date);
      return format(d, "dd 'de' MMM", { locale: ptBR });
    } catch { return ''; }
  }
}
