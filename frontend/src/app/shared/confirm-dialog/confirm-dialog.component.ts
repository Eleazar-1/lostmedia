import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    @if (open) {
      <div class="overlay" (click)="cancel.emit()">
        <div class="dialog fade-in" (click)="$event.stopPropagation()" role="dialog" aria-modal="true">
          <div class="dialog__icon" [class.dialog__icon--danger]="danger">
            <span class="material-symbols-outlined">{{ danger ? 'warning' : 'help' }}</span>
          </div>
          <h3>{{ title }}</h3>
          <p class="muted">{{ message }}</p>
          <div class="dialog__actions">
            <button class="btn btn-outline" (click)="cancel.emit()">{{ cancelText }}</button>
            <button class="btn" [class.btn-danger]="danger" [class.btn-primary]="!danger"
                    (click)="confirm.emit()">{{ confirmText }}</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .overlay {
      position: fixed; inset: 0; z-index: 900;
      background: rgba(15, 23, 42, 0.5);
      display: flex; align-items: center; justify-content: center;
      padding: 20px;
    }
    .dialog {
      background: var(--color-surface);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-lg);
      padding: 28px;
      max-width: 420px;
      width: 100%;
      text-align: center;
    }
    .dialog__icon {
      width: 60px; height: 60px; border-radius: 50%;
      background: var(--color-primary-soft);
      display: flex; align-items: center; justify-content: center;
      margin: 0 auto 14px;
    }
    .dialog__icon .material-symbols-outlined { font-size: 30px; color: var(--color-primary); }
    .dialog__icon--danger { background: var(--color-danger-bg); }
    .dialog__icon--danger .material-symbols-outlined { color: var(--color-danger); }
    .dialog h3 { font-size: 1.2rem; }
    .dialog p { margin-bottom: 22px; }
    .dialog__actions { display: flex; gap: 10px; justify-content: center; }
    .dialog__actions .btn { min-width: 120px; }
  `]
})
export class ConfirmDialogComponent {
  @Input() open = false;
  @Input() title = '¿Estás seguro?';
  @Input() message = '';
  @Input() confirmText = 'Confirmar';
  @Input() cancelText = 'Cancelar';
  @Input() danger = false;

  @Output() confirm = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();
}
