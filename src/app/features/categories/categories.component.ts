import { Component, inject, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { CategoryService } from '../../core/services/category.service';
import { NotificationService } from '../../core/services/notification.service';
import { Category } from '../../core/models/category.model';
import { CategoryFormComponent } from './components/category-form.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [
    CommonModule, MatCardModule, MatButtonModule, MatIconModule,
    MatDialogModule, MatChipsModule, MatTooltipModule, MatDividerModule,
  ],
  template: `
    <div class="categories-page">
      <div class="page-header">
        <div>
          <h1 class="page-title">Categorias</h1>
          <p class="page-subtitle">Organize suas transações por categorias personalizadas</p>
        </div>
        <button mat-flat-button color="primary" (click)="openForm()" class="add-btn">
          <mat-icon>add</mat-icon> Nova Categoria
        </button>
      </div>

      <div class="sections">
        <div class="section">
          <div class="section-header">
            <div class="section-badge income">
              <mat-icon>trending_up</mat-icon>
              <span>Receitas</span>
            </div>
            <span class="section-count">{{ incomeCategories().length }} categorias</span>
          </div>
          <div class="categories-grid">
            @for (cat of incomeCategories(); track cat.id) {
              <div class="category-card" [class.income]="cat.type === 'income'">
                <div class="cat-icon" [style.background]="cat.color + '20'" [style.color]="cat.color">
                  <mat-icon>{{ cat.icon }}</mat-icon>
                </div>
                <div class="cat-info">
                  <span class="cat-name">{{ cat.name }}</span>
                  <span class="cat-type income">Receita</span>
                </div>
                <div class="cat-actions">
                  <button mat-icon-button (click)="openForm(cat)" matTooltip="Editar">
                    <mat-icon>edit</mat-icon>
                  </button>
                  <button mat-icon-button (click)="deleteCategory(cat)" matTooltip="Excluir" class="delete-btn">
                    <mat-icon>delete_outline</mat-icon>
                  </button>
                </div>
              </div>
            }
            <button class="add-card" (click)="openFormWithType('income')">
              <mat-icon>add</mat-icon>
              <span>Adicionar</span>
            </button>
          </div>
        </div>

        <mat-divider></mat-divider>

        <div class="section">
          <div class="section-header">
            <div class="section-badge expense">
              <mat-icon>trending_down</mat-icon>
              <span>Despesas</span>
            </div>
            <span class="section-count">{{ expenseCategories().length }} categorias</span>
          </div>
          <div class="categories-grid">
            @for (cat of expenseCategories(); track cat.id) {
              <div class="category-card">
                <div class="cat-icon" [style.background]="cat.color + '20'" [style.color]="cat.color">
                  <mat-icon>{{ cat.icon }}</mat-icon>
                </div>
                <div class="cat-info">
                  <span class="cat-name">{{ cat.name }}</span>
                  <span class="cat-type expense">Despesa</span>
                </div>
                <div class="cat-actions">
                  <button mat-icon-button (click)="openForm(cat)" matTooltip="Editar">
                    <mat-icon>edit</mat-icon>
                  </button>
                  <button mat-icon-button (click)="deleteCategory(cat)" matTooltip="Excluir" class="delete-btn">
                    <mat-icon>delete_outline</mat-icon>
                  </button>
                </div>
              </div>
            }
            <button class="add-card" (click)="openFormWithType('expense')">
              <mat-icon>add</mat-icon>
              <span>Adicionar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .categories-page { animation: fadeIn 0.3s ease; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }

    .page-header {
      display: flex; align-items: flex-start; justify-content: space-between;
      margin-bottom: 28px; flex-wrap: wrap; gap: 16px;
    }

    .page-title { font-size: 28px; font-weight: 700; color: var(--text-primary); margin: 0 0 4px; }
    .page-subtitle { color: var(--text-secondary); margin: 0; font-size: 14px; }
    .add-btn { border-radius: 12px !important; gap: 4px; }

    .sections { display: flex; flex-direction: column; gap: 28px; }

    .section-header {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 16px;
    }

    .section-badge {
      display: flex; align-items: center; gap: 8px;
      padding: 6px 14px; border-radius: 20px;
      font-size: 14px; font-weight: 600;
    }

    .section-badge.income {
      background: rgba(0, 184, 148, 0.12); color: #00B894;
      mat-icon { font-size: 18px; }
    }

    .section-badge.expense {
      background: rgba(214, 48, 49, 0.12); color: #D63031;
      mat-icon { font-size: 18px; }
    }

    .section-count { font-size: 13px; color: var(--text-secondary); }

    .categories-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 12px;
    }

    .category-card {
      display: flex; align-items: center; gap: 12px;
      padding: 14px 16px; border-radius: 14px;
      background: var(--card-bg); border: 1px solid var(--border-color);
      box-shadow: var(--card-shadow); transition: all 0.2s;
    }

    .category-card:hover { transform: translateY(-2px); box-shadow: var(--card-shadow-hover); }

    .cat-icon {
      width: 42px; height: 42px; border-radius: 12px;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      mat-icon { font-size: 22px; }
    }

    .cat-info { flex: 1; display: flex; flex-direction: column; }
    .cat-name { font-size: 14px; font-weight: 600; color: var(--text-primary); }
    .cat-type { font-size: 11px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 2px; }
    .cat-type.income { color: #00B894; }
    .cat-type.expense { color: #D63031; }

    .cat-actions { display: flex; opacity: 0; transition: opacity 0.2s; }
    .category-card:hover .cat-actions { opacity: 1; }
    .delete-btn { color: var(--error-color) !important; }

    .add-card {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 8px; padding: 14px; border-radius: 14px;
      border: 2px dashed var(--border-color); background: transparent;
      color: var(--text-secondary); cursor: pointer; transition: all 0.2s;
      min-height: 70px;
      mat-icon { font-size: 24px; }
      span { font-size: 13px; }
    }

    .add-card:hover { border-color: var(--primary-color); color: var(--primary-color); background: var(--primary-bg-light); }

    @media (max-width: 600px) {
      .categories-grid { grid-template-columns: 1fr; }
      .cat-actions { opacity: 1; }
    }
  `],
})
export class CategoriesComponent implements OnInit {
  private categoryService = inject(CategoryService);
  private notification = inject(NotificationService);
  private dialog = inject(MatDialog);

  incomeCategories = this.categoryService.incomeCategories;
  expenseCategories = this.categoryService.expenseCategories;

  ngOnInit(): void { this.categoryService.loadCategories(); }

  openForm(category?: Category): void {
    const dialogRef = this.dialog.open(CategoryFormComponent, {
      data: { category },
      width: '500px',
      panelClass: 'custom-dialog',
    });
    dialogRef.afterClosed().subscribe((result) => {
      if (result) this.categoryService.loadCategories();
    });
  }

  openFormWithType(type: 'income' | 'expense'): void {
    const dialogRef = this.dialog.open(CategoryFormComponent, {
      data: { category: undefined },
      width: '500px',
      panelClass: 'custom-dialog',
    });
    dialogRef.componentInstance.form.patchValue({ type });
    dialogRef.afterClosed().subscribe((result) => {
      if (result) this.categoryService.loadCategories();
    });
  }

  deleteCategory(cat: Category): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Excluir Categoria',
        message: `Tem certeza que deseja excluir "${cat.name}"? As transações desta categoria não serão excluídas.`,
        confirmText: 'Excluir',
        danger: true,
      },
    });
    dialogRef.afterClosed().subscribe((confirmed) => {
      if (confirmed) {
        this.categoryService.delete(cat.id);
        this.notification.success('Categoria excluída!');
      }
    });
  }
}
