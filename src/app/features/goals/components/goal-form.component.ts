import { Component, Inject, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { GoalService } from '../../../core/services/goal.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Goal } from '../../../core/models/goal.model';
import { format } from 'date-fns';

export interface GoalFormData { goal?: Goal; }

function formatBRL(value: number): string {
  return 'R$ ' + value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function parseBRL(str: string): number {
  return parseFloat(str.replace('R$', '').trim().replace(/\./g, '').replace(',', '.')) || 0;
}

const GOAL_ICONS = ['flag', 'home', 'directions_car', 'flight', 'school', 'computer', 'phone_android', 'savings', 'beach_access', 'favorite', 'child_care', 'business'];
const PALETTE = ['#6C5CE7', '#00B894', '#0984E3', '#E17055', '#FDCB6E', '#A29BFE', '#F44336', '#2196F3', '#FF9800', '#9C27B0', '#4CAF50', '#00BCD4'];

@Component({
  selector: 'app-goal-form',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatDialogModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatIconModule, MatDatepickerModule, MatNativeDateModule,
  ],
  template: `
    <div class="form-dialog">
      <div class="dialog-header">
        <div class="preview-icon" [style.background]="selectedColor() + '20'" [style.color]="selectedColor()">
          <mat-icon>{{ selectedIcon() }}</mat-icon>
        </div>
        <div>
          <h2>{{ isEdit() ? 'Editar' : 'Nova' }} Meta</h2>
          <p>Defina um objetivo financeiro</p>
        </div>
        <button mat-icon-button [mat-dialog-close]="false"><mat-icon>close</mat-icon></button>
      </div>

      <form [formGroup]="form" (ngSubmit)="onSubmit()">
        <mat-dialog-content>
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Nome da meta</mat-label>
            <input matInput formControlName="name" placeholder="Ex: Viagem para Europa, Carro novo...">
            @if (form.get('name')?.hasError('required') && form.get('name')?.touched) {
              <mat-error>Nome é obrigatório</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Descrição (opcional)</mat-label>
            <textarea matInput formControlName="description" rows="2" placeholder="Detalhes sobre a meta..."></textarea>
          </mat-form-field>

          <div class="form-row">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Valor alvo</mat-label>
              <input matInput formControlName="targetAmount" type="text" inputmode="numeric"
                     placeholder="R$ 0,00" (input)="onAmountInput($event)">
              @if (form.get('targetAmount')?.hasError('required') && form.get('targetAmount')?.touched) {
                <mat-error>Valor é obrigatório</mat-error>
              }
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Prazo</mat-label>
              <input matInput [matDatepicker]="picker" formControlName="deadline" [min]="minDate" placeholder="dd/mm/aaaa">
              <mat-datepicker-toggle matIconSuffix [for]="picker"></mat-datepicker-toggle>
              <mat-datepicker #picker></mat-datepicker>
            </mat-form-field>
          </div>

          <div class="section-label">Ícone</div>
          <div class="icons-grid">
            @for (icon of icons; track icon) {
              <button type="button" class="icon-btn" [class.selected]="selectedIcon() === icon" (click)="selectedIcon.set(icon)">
                <mat-icon>{{ icon }}</mat-icon>
              </button>
            }
          </div>

          <div class="section-label">Cor</div>
          <div class="colors-grid">
            @for (color of colors; track color) {
              <button type="button" class="color-btn" [class.selected]="selectedColor() === color" [style.background]="color" (click)="selectedColor.set(color)">
                @if (selectedColor() === color) { <mat-icon>check</mat-icon> }
              </button>
            }
          </div>
        </mat-dialog-content>

        <mat-dialog-actions align="end">
          <button mat-stroked-button type="button" [mat-dialog-close]="false">Cancelar</button>
          <button mat-flat-button color="primary" type="submit">
            <mat-icon>{{ isEdit() ? 'save' : 'add' }}</mat-icon>
            {{ isEdit() ? 'Salvar' : 'Criar meta' }}
          </button>
        </mat-dialog-actions>
      </form>
    </div>
  `,
  styles: [`
    .form-dialog { min-width: 460px; }
    .dialog-header { display: flex; align-items: center; gap: 16px; padding: 20px 24px 0; }
    .preview-icon { width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: all 0.2s; }
    .dialog-header > div:nth-child(2) { flex: 1; }
    .dialog-header h2 { margin: 0; font-size: 18px; font-weight: 700; color: var(--text-primary) !important; }
    .dialog-header p { margin: 2px 0 0; font-size: 13px; color: var(--text-secondary) !important; }
    mat-dialog-content { padding: 16px 24px !important; }
    .full-width { width: 100%; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .section-label { font-size: 13px; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; margin: 16px 0 8px; }
    .icons-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; }
    .icon-btn { width: 40px; height: 40px; border-radius: 10px; border: 2px solid transparent; background: var(--card-hover); display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.15s; mat-icon { font-size: 20px; color: var(--text-secondary); } }
    .icon-btn.selected { border-color: var(--primary-color); background: var(--primary-bg-light); mat-icon { color: var(--primary-color); } }
    .colors-grid { display: flex; flex-wrap: wrap; gap: 8px; }
    .color-btn { width: 32px; height: 32px; border-radius: 50%; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: transform 0.15s; mat-icon { font-size: 16px; color: white; } }
    .color-btn.selected { transform: scale(1.15); outline: 3px solid var(--primary-color); outline-offset: 2px; }
    mat-dialog-actions { padding: 8px 24px 20px !important; gap: 8px; button { border-radius: 10px !important; } }
  `],
})
export class GoalFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private goalService = inject(GoalService);
  private notification = inject(NotificationService);
  private dialogRef = inject(MatDialogRef<GoalFormComponent>);

  isEdit = signal(false);
  selectedIcon = signal('flag');
  selectedColor = signal('#6C5CE7');
  minDate = new Date();
  icons = GOAL_ICONS;
  colors = PALETTE;

  form = this.fb.group({
    name: ['', Validators.required],
    description: [''],
    targetAmount: ['' as string, Validators.required],
    deadline: [null as Date | null, Validators.required],
  });

  constructor(@Inject(MAT_DIALOG_DATA) public data: GoalFormData) {}

  ngOnInit(): void {
    if (this.data?.goal) {
      this.isEdit.set(true);
      const g = this.data.goal;
      this.form.patchValue({
        name: g.name, description: g.description || '',
        targetAmount: formatBRL(g.targetAmount),
        deadline: new Date(g.deadline),
      });
      this.selectedIcon.set(g.icon);
      this.selectedColor.set(g.color);
    }
  }

  onAmountInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = input.value.replace(/\D/g, '');
    const cents = parseInt(digits || '0', 10);
    const formatted = cents > 0 ? formatBRL(cents / 100) : '';
    input.value = formatted;
    this.form.get('targetAmount')!.setValue(formatted, { emitEvent: false });
    input.setSelectionRange(formatted.length, formatted.length);
  }

  onSubmit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const { name, description, targetAmount, deadline } = this.form.value;
    const amountNum = parseBRL(targetAmount as string);
    if (amountNum <= 0) { this.form.get('targetAmount')!.setErrors({ required: true }); return; }
    const payload = {
      name: name!, description: description || undefined, targetAmount: amountNum,
      currentAmount: this.data?.goal?.currentAmount || 0,
      deadline: format(new Date(deadline!), 'yyyy-MM-dd'),
      status: 'active' as const,
      icon: this.selectedIcon(), color: this.selectedColor(),
    };
    if (this.isEdit()) {
      this.goalService.update(this.data.goal!.id, payload);
      this.notification.success('Meta atualizada!');
    } else {
      this.goalService.create(payload);
      this.notification.success('Meta criada!');
    }
    this.dialogRef.close(true);
  }
}
