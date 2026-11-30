import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  template: `
    <div class="empty">
      <div class="empty__icon">
        <span class="material-symbols-outlined">{{ icon }}</span>
      </div>
      <h3>{{ title }}</h3>
      @if (message) { <p class="muted">{{ message }}</p> }
      <div class="empty__action">
        <ng-content></ng-content>
      </div>
    </div>
  `,
  styles: [`
    .empty {
      text-align: center;
      padding: 56px 24px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }
    .empty__icon {
      width: 76px; height: 76px;
      border-radius: 50%;
      background: var(--color-primary-soft);
      display: flex; align-items: center; justify-content: center;
      margin-bottom: 8px;
    }
    .empty__icon .material-symbols-outlined {
      font-size: 38px; color: var(--color-primary);
    }
    .empty h3 { font-size: 1.2rem; }
    .empty p { max-width: 420px; }
    .empty__action { margin-top: 14px; }
  `]
})
export class EmptyStateComponent {
  @Input() icon = 'inbox';
  @Input({ required: true }) title!: string;
  @Input() message = '';
}
