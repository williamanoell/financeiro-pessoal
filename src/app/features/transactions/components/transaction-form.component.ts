import { Component, Inject, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatChipsModule } from '@angular/material/chips';
import { TransactionService } from '../../../core/services/transaction.service';
import { CategoryService } from '../../../core/services/category.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Transaction } from '../../../core/models/transaction.model';
import { Category } from '../../../core/models/category.model';
import { format } from 'date-fns';

export interface TransactionFormData {
  transaction?: Transaction;
}

function formatBRL(value: number): string {
  return 'R$ ' + value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function parseBRL(str: string): number {
  return parseFloat(str.replace('R$', '').trim().replace(/\./g, '').replace(',', '.')) || 0;
}

@Component({
  selector: 'app-transaction-form',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule,
    MatIconModule, MatSelectModule, MatDatepickerModule, MatNativeDateModule,
    MatButtonToggleModule, MatChipsModule,
  ],
  template: `
    <div class="form-dialog">
      <div class="dialog-header">
        <div class="header-icon" [class.income]="form.get('type')?.value === 'income'" [class.expense]="form.get('type')?.value === 'expense'">
          <mat-icon>{{ form.get('type')?.value === 'income' ? 'trending_up' : 'trending_down' }}</mat-icon>
        </div>
        <div>
          <h2>{{ isEdit() ? 'Editar' : 'Nova' }} Transação</h2>
          <p>{{ isEdit() ? 'Atualize os dados da transação' : 'Preencha os dados para registrar' }}</p>
        </div>
        <button mat-icon-button [mat-dialog-close]="false" class="close-btn">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <form [formGroup]="form" (ngSubmit)="onSubmit()">
        <mat-dialog-content>
          <div class="type-toggle">
            <mat-button-toggle-group formControlName="type" class="type-group">
              <mat-button-toggle value="expense" class="expense-toggle">
                <mat-icon>trending_down</mat-icon> Despesa
              </mat-button-toggle>
              <mat-button-toggle value="income" class="income-toggle">
                <mat-icon>trending_up</mat-icon> Receita
              </mat-button-toggle>
            </mat-button-toggle-group>
          </div>

          <div class="form-row">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Valor</mat-label>
              <input matInput formControlName="amount" type="text" inputmode="numeric"
                     placeholder="R$ 0,00" (input)="onAmountInput($event)">
              @if (form.get('amount')?.hasError('required') && form.get('amount')?.touched) {
                <mat-error>Valor é obrigatório</mat-error>
              }
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Data</mat-label>
              <input matInput [matDatepicker]="picker" formControlName="date" placeholder="dd/mm/aaaa">
              <mat-datepicker-toggle matIconSuffix [for]="picker"></mat-datepicker-toggle>
              <mat-datepicker #picker></mat-datepicker>
              @if (form.get('date')?.hasError('required') && form.get('date')?.touched) {
                <mat-error>Data é obrigatória</mat-error>
              }
            </mat-form-field>
          </div>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Descrição</mat-label>
            <input matInput formControlName="description" placeholder="Ex: Supermercado, Salário...">
            @if (form.get('description')?.hasError('required') && form.get('description')?.touched) {
              <mat-error>Descrição é obrigatória</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Categoria</mat-label>
            <mat-select formControlName="categoryId">
              @for (cat of filteredCategories(); track cat.id) {
                <mat-option [value]="cat.id">
                  <div class="cat-option">
                    <div class="cat-dot" [style.background]="cat.color"></div>
                    {{ cat.name }}
                  </div>
                </mat-option>
              }
            </mat-select>
            @if (form.get('categoryId')?.hasError('required') && form.get('categoryId')?.touched) {
              <mat-error>Categoria é obrigatória</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Observações (opcional)</mat-label>
            <textarea matInput formControlName="notes" rows="2" placeholder="Detalhes adicionais..."></textarea>
          </mat-form-field>
        </mat-dialog-content>

        <mat-dialog-actions align="end">
          <button mat-stroked-button type="button" [mat-dialog-close]="false">Cancelar</button>
          <button
            mat-flat-button
            [color]="form.get('type')?.value === 'income' ? 'accent' : 'primary'"
            type="submit">
            <mat-icon>{{ isEdit() ? 'save' : 'add' }}</mat-icon>
            {{ isEdit() ? 'Salvar' : 'Adicionar' }}
          </button>
        </mat-dialog-actions>
      </form>
    </div>
  `,
  styles: [`
    .form-dialog { min-width: 480px; }

    .dialog-header {
      display: flex; align-items: center; gap: 16px; padding: 20px 24px 0;
      margin-bottom: 4px;
    }

    .header-icon {
      width: 48px; height: 48px; border-radius: 14px;
      display: flex; align-items: center; justify-content: center;
      background: rgba(108, 92, 231, 0.12);
      mat-icon { color: #6C5CE7; }
    }

    .header-icon.income { background: rgba(0, 184, 148, 0.12); mat-icon { color: #00B894; } }
    .header-icon.expense { background: rgba(214, 48, 49, 0.12); mat-icon { color: #D63031; } }

    .dialog-header > div { flex: 1; }
    .dialog-header h2 { margin: 0; font-size: 18px; font-weight: 700; color: var(--text-primary) !important; }
    .dialog-header p { margin: 2px 0 0; font-size: 13px; color: var(--text-secondary) !important; }

    .close-btn { flex-shrink: 0; }

    mat-dialog-content { padding: 16px 24px !important; }

    .type-toggle { margin-bottom: 16px; }

    .type-group {
      width: 100%;
      mat-button-toggle { flex: 1; border-radius: 8px !important; }
    }

    .income-toggle.mat-button-toggle-checked { background: rgba(0, 184, 148, 0.12) !important; color: #00B894 !important; }
    .expense-toggle.mat-button-toggle-checked { background: rgba(214, 48, 49, 0.12) !important; color: #D63031 !important; }

    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

    .full-width { width: 100%; }

    .cat-option { display: flex; align-items: center; gap: 10px; }
    .cat-dot { width: 12px; height: 12px; border-radius: 50%; flex-shrink: 0; }

    mat-dialog-actions {
      padding: 8px 24px 20px !important; gap: 8px;
      button { border-radius: 10px !important; min-width: 100px; }
    }

    @media (max-width: 600px) {
      .form-dialog { min-width: unset; width: 100%; }
      .form-row { grid-template-columns: 1fr; }
    }
  `],
})
export class TransactionFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private transactionService = inject(TransactionService);
  private categoryService = inject(CategoryService);
  private notification = inject(NotificationService);
  private dialogRef = inject(MatDialogRef<TransactionFormComponent>);

  isEdit = signal(false);

  form = this.fb.group({
    type: ['expense'],
    amount: ['' as string, Validators.required],
    description: ['', Validators.required],
    categoryId: ['', Validators.required],
    date: [new Date(), Validators.required],
    notes: [''],
  });

  filteredCategories = signal<Category[]>([]);

  constructor(@Inject(MAT_DIALOG_DATA) public data: TransactionFormData) {}

  ngOnInit(): void {
    if (this.data?.transaction) {
      this.isEdit.set(true);
      const t = this.data.transaction;
      this.form.patchValue({
        type: t.type,
        amount: formatBRL(t.amount),
        description: t.description,
        categoryId: t.categoryId,
        date: new Date(t.date),
        notes: t.notes || '',
      });
    }
    this.updateCategories();
    this.form.get('type')?.valueChanges.subscribe(() => this.updateCategories());
  }

  onAmountInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = input.value.replace(/\D/g, '');
    const cents = parseInt(digits || '0', 10);
    const formatted = cents > 0 ? formatBRL(cents / 100) : '';
    input.value = formatted;
    this.form.get('amount')!.setValue(formatted, { emitEvent: false });
    input.setSelectionRange(formatted.length, formatted.length);
  }

  private updateCategories(): void {
    const type = this.form.get('type')?.value as 'income' | 'expense';
    const cats = type === 'income'
      ? this.categoryService.incomeCategories()
      : this.categoryService.expenseCategories();
    this.filteredCategories.set(cats);
    if (cats.length > 0 && !this.isEdit()) {
      this.form.patchValue({ categoryId: cats[0].id });
    }
  }

  onSubmit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const { type, amount, description, categoryId, date, notes } = this.form.value;
    const amountNum = parseBRL(amount as string);
    if (amountNum <= 0) { this.form.get('amount')!.setErrors({ required: true }); return; }
    const payload = {
      type: type as 'income' | 'expense',
      amount: amountNum,
      description: description!,
      categoryId: categoryId!,
      date: format(new Date(date!), 'yyyy-MM-dd'),
      notes: notes || undefined,
    };
    if (this.isEdit()) {
      this.transactionService.update(this.data.transaction!.id, payload);
      this.notification.success('Transação atualizada!');
    } else {
      this.transactionService.create(payload);
      this.notification.success('Transação adicionada!');
    }
    this.dialogRef.close(true);
  }
}
