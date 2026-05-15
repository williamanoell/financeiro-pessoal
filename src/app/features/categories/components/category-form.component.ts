import { Component, Inject, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { CategoryService } from '../../../core/services/category.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Category } from '../../../core/models/category.model';

export interface CategoryFormData { category?: Category; }

const CATEGORY_ICONS = [
  'restaurant', 'directions_car', 'home', 'local_hospital', 'school',
  'sports_esports', 'checkroom', 'devices', 'payments', 'work',
  'trending_up', 'add_circle', 'remove_circle', 'shopping_cart',
  'flight', 'pets', 'fitness_center', 'local_gas_station',
  'movie', 'music_note', 'book', 'wifi', 'phone', 'savings',
];

const PALETTE = [
  '#6C5CE7', '#00B894', '#0984E3', '#E17055', '#FDCB6E',
  '#A29BFE', '#55EFC4', '#74B9FF', '#FF7675', '#FFF176',
  '#F44336', '#E91E63', '#9C27B0', '#3F51B5', '#2196F3',
  '#00BCD4', '#4CAF50', '#8BC34A', '#FF9800', '#795548',
];

@Component({
  selector: 'app-category-form',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatDialogModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatIconModule, MatButtonToggleModule,
  ],
  template: `
    <div class="form-dialog">
      <div class="dialog-header">
        <div class="preview-icon" [style.background]="selectedColor() + '20'" [style.color]="selectedColor()">
          <mat-icon>{{ selectedIcon() }}</mat-icon>
        </div>
        <div>
          <h2>{{ isEdit() ? 'Editar' : 'Nova' }} Categoria</h2>
          <p>Personalize sua categoria financeira</p>
        </div>
        <button mat-icon-button [mat-dialog-close]="false">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <form [formGroup]="form" (ngSubmit)="onSubmit()">
        <mat-dialog-content>
          <div class="type-toggle">
            <mat-button-toggle-group formControlName="type" class="type-group">
              <mat-button-toggle value="expense">
                <mat-icon>trending_down</mat-icon> Despesa
              </mat-button-toggle>
              <mat-button-toggle value="income">
                <mat-icon>trending_up</mat-icon> Receita
              </mat-button-toggle>
            </mat-button-toggle-group>
          </div>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Nome da categoria</mat-label>
            <input matInput formControlName="name" placeholder="Ex: Alimentação, Salário...">
            @if (form.get('name')?.hasError('required') && form.get('name')?.touched) {
              <mat-error>Nome é obrigatório</mat-error>
            }
          </mat-form-field>

          <div class="section-label">Ícone</div>
          <div class="icons-grid">
            @for (icon of icons; track icon) {
              <button
                type="button"
                class="icon-btn"
                [class.selected]="selectedIcon() === icon"
                (click)="selectIcon(icon)">
                <mat-icon>{{ icon }}</mat-icon>
              </button>
            }
          </div>

          <div class="section-label">Cor</div>
          <div class="colors-grid">
            @for (color of colors; track color) {
              <button
                type="button"
                class="color-btn"
                [class.selected]="selectedColor() === color"
                [style.background]="color"
                (click)="selectColor(color)">
                @if (selectedColor() === color) {
                  <mat-icon>check</mat-icon>
                }
              </button>
            }
          </div>
        </mat-dialog-content>

        <mat-dialog-actions align="end">
          <button mat-stroked-button type="button" [mat-dialog-close]="false">Cancelar</button>
          <button mat-flat-button color="primary" type="submit">
            <mat-icon>{{ isEdit() ? 'save' : 'add' }}</mat-icon>
            {{ isEdit() ? 'Salvar' : 'Criar' }}
          </button>
        </mat-dialog-actions>
      </form>
    </div>
  `,
  styles: [`
    .form-dialog { min-width: 460px; }

    .dialog-header {
      display: flex; align-items: center; gap: 16px; padding: 20px 24px 0;
    }

    .preview-icon {
      width: 48px; height: 48px; border-radius: 14px;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      transition: all 0.2s;
    }

    .dialog-header > div:nth-child(2) { flex: 1; }
    .dialog-header h2 { margin: 0; font-size: 18px; font-weight: 700; color: var(--text-primary) !important; }
    .dialog-header p { margin: 2px 0 0; font-size: 13px; color: var(--text-secondary) !important; }

    mat-dialog-content { padding: 16px 24px !important; }

    .type-toggle { margin-bottom: 16px; }
    .type-group { width: 100%; mat-button-toggle { flex: 1; } }
    .full-width { width: 100%; }

    .section-label {
      font-size: 13px; font-weight: 600; color: var(--text-secondary);
      text-transform: uppercase; letter-spacing: 0.5px; margin: 16px 0 8px;
    }

    .icons-grid {
      display: grid; grid-template-columns: repeat(8, 1fr); gap: 6px;
    }

    .icon-btn {
      width: 40px; height: 40px; border-radius: 10px; border: 2px solid transparent;
      background: var(--card-hover); display: flex; align-items: center; justify-content: center;
      cursor: pointer; transition: all 0.15s;
      mat-icon { font-size: 20px; color: var(--text-secondary); }
    }

    .icon-btn:hover { background: var(--primary-bg-light); mat-icon { color: var(--primary-color); } }
    .icon-btn.selected { border-color: var(--primary-color); background: var(--primary-bg-light); mat-icon { color: var(--primary-color); } }

    .colors-grid { display: flex; flex-wrap: wrap; gap: 8px; }

    .color-btn {
      width: 32px; height: 32px; border-radius: 50%; border: none;
      cursor: pointer; display: flex; align-items: center; justify-content: center;
      transition: transform 0.15s; position: relative;
      mat-icon { font-size: 16px; color: white; }
    }

    .color-btn:hover { transform: scale(1.15); }
    .color-btn.selected { transform: scale(1.15); outline: 3px solid var(--primary-color); outline-offset: 2px; }

    mat-dialog-actions { padding: 8px 24px 20px !important; gap: 8px; button { border-radius: 10px !important; } }
  `],
})
export class CategoryFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private categoryService = inject(CategoryService);
  private notification = inject(NotificationService);
  private dialogRef = inject(MatDialogRef<CategoryFormComponent>);

  isEdit = signal(false);
  selectedIcon = signal('category');
  selectedColor = signal('#6C5CE7');

  icons = CATEGORY_ICONS;
  colors = PALETTE;

  form = this.fb.group({
    name: ['', Validators.required],
    type: ['expense'],
  });

  constructor(@Inject(MAT_DIALOG_DATA) public data: CategoryFormData) {}

  ngOnInit(): void {
    if (this.data?.category) {
      this.isEdit.set(true);
      const c = this.data.category;
      this.form.patchValue({ name: c.name, type: c.type });
      this.selectedIcon.set(c.icon);
      this.selectedColor.set(c.color);
    }
  }

  selectIcon(icon: string): void { this.selectedIcon.set(icon); }
  selectColor(color: string): void { this.selectedColor.set(color); }

  onSubmit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const { name, type } = this.form.value;
    const payload = {
      name: name!,
      type: type as 'income' | 'expense',
      icon: this.selectedIcon(),
      color: this.selectedColor(),
    };
    if (this.isEdit()) {
      this.categoryService.update(this.data.category!.id, payload);
      this.notification.success('Categoria atualizada!');
    } else {
      this.categoryService.create(payload);
      this.notification.success('Categoria criada!');
    }
    this.dialogRef.close(true);
  }
}
