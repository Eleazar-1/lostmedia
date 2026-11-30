import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-spinner',
  standalone: true,
  template: `
    <div class="spinner-wrap" [style.padding.px]="padding">
      <span class="spinner" [style.width.px]="size" [style.height.px]="size"></span>
      @if (label) { <span class="spinner__label">{{ label }}</span> }
    </div>
  `,
  styles: [`
    .spinner-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
    }
    .spinner {
      display: inline-block;
      border: 3px solid var(--color-border);
      border-top-color: var(--color-primary);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    .spinner__label { color: var(--color-text-muted); font-size: 0.9rem; }
  `]
})
export class SpinnerComponent {
  @Input() size = 36;
  @Input() padding = 40;
  @Input() label = '';
}
