import { Injectable } from '@angular/core';
import { MatSnackBar, MatSnackBarConfig } from '@angular/material/snack-bar';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  constructor(private snackBar: MatSnackBar) {}

  success(message: string): void {
    this.show(message, 'success-snackbar', 'check_circle');
  }

  error(message: string): void {
    this.show(message, 'error-snackbar', 'error');
  }

  warning(message: string): void {
    this.show(message, 'warning-snackbar', 'warning');
  }

  info(message: string): void {
    this.show(message, 'info-snackbar', 'info');
  }

  private show(message: string, panelClass: string, _icon: string): void {
    const config: MatSnackBarConfig = {
      duration: 4000,
      horizontalPosition: 'right',
      verticalPosition: 'top',
      panelClass: [panelClass],
    };
    this.snackBar.open(message, '✕', config);
  }
}
