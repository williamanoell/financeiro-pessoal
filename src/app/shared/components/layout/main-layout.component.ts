import { Component, signal, computed, inject, OnInit, HostListener } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatListModule } from '@angular/material/list';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatBadgeModule } from '@angular/material/badge';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { TransactionService } from '../../../core/services/transaction.service';

interface NavItem {
  path: string;
  icon: string;
  label: string;
}

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [
    CommonModule, RouterOutlet, RouterLink, RouterLinkActive,
    MatSidenavModule, MatToolbarModule, MatIconModule, MatButtonModule,
    MatListModule, MatTooltipModule, MatMenuModule, MatDividerModule, MatBadgeModule,
  ],
  template: `
    <mat-sidenav-container class="layout-container" [class.dark-mode]="isDark()">
      <mat-sidenav
        #sidenav
        [mode]="isMobile() ? 'over' : 'side'"
        [opened]="!isMobile() || sidenavOpen()"
        class="sidenav"
        [class.collapsed]="collapsed() && !isMobile()">

        <div class="sidenav-header">
          <div class="logo-container">
            <div class="logo-icon">
              <mat-icon>account_balance_wallet</mat-icon>
            </div>
            @if (!collapsed() || isMobile()) {
              <div class="logo-text">
                <span class="logo-title">FinançasPro</span>
                <span class="logo-subtitle">Controle Financeiro</span>
              </div>
            }
          </div>
          @if (!isMobile()) {
            <button mat-icon-button class="collapse-btn" (click)="toggleCollapse()">
              <mat-icon>{{ collapsed() ? 'chevron_right' : 'chevron_left' }}</mat-icon>
            </button>
          }
        </div>

        <div class="user-section" [class.collapsed]="collapsed() && !isMobile()">
          <div class="avatar" [style.background]="avatarColor()">
            {{ userInitials() }}
          </div>
          @if (!collapsed() || isMobile()) {
            <div class="user-info">
              <span class="user-name">{{ currentUser()?.name }}</span>
              <span class="user-email">{{ currentUser()?.email }}</span>
            </div>
          }
        </div>

        <mat-divider></mat-divider>

        <nav class="nav-list">
          @for (item of navItems; track item.path) {
            <a
              class="nav-item"
              [routerLink]="item.path"
              routerLinkActive="active"
              [matTooltip]="collapsed() && !isMobile() ? item.label : ''"
              matTooltipPosition="right"
              (click)="isMobile() && sidenav.close()">
              <mat-icon class="nav-icon">{{ item.icon }}</mat-icon>
              @if (!collapsed() || isMobile()) {
                <span class="nav-label">{{ item.label }}</span>
              }
            </a>
          }
        </nav>

        <div class="sidenav-footer">
          <mat-divider></mat-divider>
          <button
            mat-button
            class="logout-btn"
            (click)="logout()"
            [matTooltip]="collapsed() && !isMobile() ? 'Sair' : ''"
            matTooltipPosition="right">
            <mat-icon>logout</mat-icon>
            @if (!collapsed() || isMobile()) {
              <span>Sair</span>
            }
          </button>
        </div>
      </mat-sidenav>

      <mat-sidenav-content class="main-content">
        <mat-toolbar class="toolbar">
          @if (isMobile()) {
            <button mat-icon-button (click)="sidenav.toggle()">
              <mat-icon>menu</mat-icon>
            </button>
          }
          <span class="toolbar-spacer"></span>

          <div class="balance-chip">
            <mat-icon>account_balance</mat-icon>
            <span>{{ allTimeSummary().balance | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</span>
          </div>

          <button mat-icon-button (click)="toggleTheme()" [matTooltip]="isDark() ? 'Modo Claro' : 'Modo Escuro'">
            <mat-icon>{{ isDark() ? 'light_mode' : 'dark_mode' }}</mat-icon>
          </button>

          <button mat-icon-button [matMenuTriggerFor]="userMenu">
            <div class="toolbar-avatar" [style.background]="avatarColor()">{{ userInitials() }}</div>
          </button>

          <mat-menu #userMenu="matMenu">
            <div class="user-menu-header">
              <strong>{{ currentUser()?.name }}</strong>
              <small>{{ currentUser()?.email }}</small>
            </div>
            <mat-divider></mat-divider>
            <button mat-menu-item (click)="logout()">
              <mat-icon>logout</mat-icon> Sair
            </button>
          </mat-menu>
        </mat-toolbar>

        <div class="content-area">
          <router-outlet></router-outlet>
        </div>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: [`
    :host { display: block; height: 100vh; }

    .layout-container { height: 100vh; }

    .sidenav {
      width: 260px;
      background: var(--sidebar-bg);
      border-right: 1px solid var(--border-color);
      transition: width 0.3s ease;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    .sidenav.collapsed { width: 72px; }

    .sidenav-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 20px 16px;
      min-height: 72px;
    }

    .logo-container {
      display: flex;
      align-items: center;
      gap: 12px;
      overflow: hidden;
    }

    .logo-icon {
      width: 40px;
      height: 40px;
      border-radius: 12px;
      background: var(--primary-gradient);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      mat-icon { color: white; font-size: 22px; }
    }

    .logo-text {
      display: flex;
      flex-direction: column;
      white-space: nowrap;
    }

    .logo-title {
      font-size: 16px;
      font-weight: 700;
      color: var(--text-primary);
      line-height: 1.2;
    }

    .logo-subtitle {
      font-size: 11px;
      color: var(--text-secondary);
      line-height: 1.2;
    }

    .collapse-btn { flex-shrink: 0; color: var(--text-secondary); }

    .user-section {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      margin: 0 8px 8px;
      border-radius: 12px;
      background: var(--card-hover);
      overflow: hidden;
      transition: all 0.3s;
    }

    .user-section.collapsed { justify-content: center; padding: 12px 8px; }

    .avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 13px;
      font-weight: 700;
      flex-shrink: 0;
    }

    .user-info {
      display: flex;
      flex-direction: column;
      overflow: hidden;
      min-width: 0;
    }

    .user-name {
      font-size: 13px;
      font-weight: 600;
      color: var(--text-primary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .user-email {
      font-size: 11px;
      color: var(--text-secondary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .nav-list {
      flex: 1;
      padding: 8px;
      overflow-y: auto;
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 12px;
      border-radius: 12px;
      text-decoration: none;
      color: var(--text-secondary);
      font-size: 14px;
      font-weight: 500;
      margin-bottom: 4px;
      transition: all 0.2s ease;
      white-space: nowrap;
      overflow: hidden;
    }

    .nav-item:hover {
      background: var(--card-hover);
      color: var(--primary-color);
    }

    .nav-item.active {
      background: var(--primary-bg-light);
      color: var(--primary-color);
      font-weight: 600;
    }

    .nav-icon { font-size: 20px; flex-shrink: 0; }

    .sidenav-footer { padding: 8px; }

    .logout-btn {
      width: 100%;
      justify-content: flex-start;
      gap: 12px;
      padding: 12px;
      border-radius: 12px;
      color: var(--error-color);
      font-size: 14px;
    }

    .logout-btn mat-icon { margin-right: 0; }

    .toolbar {
      background: var(--toolbar-bg);
      border-bottom: 1px solid var(--border-color);
      box-shadow: none;
      height: 64px;
      padding: 0 16px;
      position: sticky;
      top: 0;
      z-index: 100;
      backdrop-filter: blur(10px);
    }

    .toolbar-spacer { flex: 1; }

    .balance-chip {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 6px 14px;
      border-radius: 20px;
      background: var(--primary-bg-light);
      color: var(--primary-color);
      font-size: 14px;
      font-weight: 600;
      margin-right: 8px;
      mat-icon { font-size: 18px; }
    }

    .toolbar-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 12px;
      font-weight: 700;
    }

    .user-menu-header {
      padding: 12px 16px;
      display: flex;
      flex-direction: column;
      strong { color: var(--text-primary); }
      small { color: var(--text-secondary); font-size: 12px; }
    }

    .main-content { background: var(--bg-primary); }

    .content-area {
      padding: 24px;
      min-height: calc(100vh - 64px);
    }

    @media (max-width: 768px) {
      .content-area { padding: 16px; }
      .balance-chip { display: none; }
    }
  `],
})
export class MainLayoutComponent implements OnInit {
  private authService = inject(AuthService);
  private themeService = inject(ThemeService);
  private transactionService = inject(TransactionService);

  collapsed = signal(false);
  sidenavOpen = signal(false);
  isMobile = signal(false);

  currentUser = this.authService.currentUser;
  isDark = computed(() => this.themeService.theme() === 'dark');
  allTimeSummary = this.transactionService.allTimeSummary;

  navItems: NavItem[] = [
    { path: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
    { path: '/transactions', icon: 'swap_horiz', label: 'Transações' },
    { path: '/categories', icon: 'category', label: 'Categorias' },
    { path: '/goals', icon: 'flag', label: 'Metas' },
  ];

  userInitials = computed(() => {
    const name = this.currentUser()?.name || '';
    return name.split(' ').slice(0, 2).map((n) => n[0]).join('').toUpperCase();
  });

  avatarColor = computed(() => {
    const colors = ['#6C5CE7', '#00B894', '#0984E3', '#E17055', '#FDCB6E', '#A29BFE'];
    const name = this.currentUser()?.name || '';
    const idx = name.charCodeAt(0) % colors.length;
    return colors[idx];
  });

  @HostListener('window:resize')
  onResize() { this.checkMobile(); }

  ngOnInit(): void { this.checkMobile(); }

  private checkMobile(): void { this.isMobile.set(window.innerWidth < 768); }

  toggleCollapse(): void { this.collapsed.update((v) => !v); }

  toggleTheme(): void { this.themeService.toggle(); }

  logout(): void { this.authService.logout(); }
}
