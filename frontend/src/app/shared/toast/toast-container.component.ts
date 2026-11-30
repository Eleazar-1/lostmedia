import { Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div class="toast-wrap" aria-live="polite">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast toast--{{ toast.type }} fade-in" (click)="toastService.dismiss(toast.id)">
          <span class="material-symbols-outlined">{{ icon(toast.type) }}</span>
          <span class="toast__msg">{{ toast.message }}</span>
          <button class="toast__close" aria-label="Cerrar">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>
      }
    </div>
  `,
  styles: [`
    .toast-wrap {
      position: fixed;
      bottom: 22px;
      right: 22px;
      z-index: 1000;
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-width: min(92vw, 380px);
    }
    .toast {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 13px 14px;
      border-radius: var(--radius-md);
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      box-shadow: var(--shadow-lg);
      cursor: pointer;
    }
    .toast__msg { flex: 1; font-size: 0.9rem; font-weight: 500; }
    .toast .material-symbols-outlined { font-size: 22px; }
    .toast__close {
      background: transparent; border: none; cursor: pointer;
      color: var(--color-text-muted); display: inline-flex;
    }
    .toast__close .material-symbols-outlined { font-size: 18px; }
    .toast--success { border-left: 4px solid var(--color-success); }
    .toast--success > .material-symbols-outlined { color: var(--color-success); }
    .toast--error { border-left: 4px solid var(--color-danger); }
    .toast--error > .material-symbols-outlined { color: var(--color-danger); }
    .toast--info { border-left: 4px solid var(--color-info); }
    .toast--info > .material-symbols-outlined { color: var(--color-info); }
    @media (max-width: 500px) {
      .toast-wrap { left: 16px; right: 16px; bottom: 16px; max-width: none; }
    }
  `]
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);

  icon(type: string): string {
    switch (type) {
      case 'success': return 'check_circle';
      case 'error': return 'error';
      default: return 'info';
    }
  }
}
