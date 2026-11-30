import { Component, Input, computed, signal } from '@angular/core';

@Component({
  selector: 'app-avatar',
  standalone: true,
  template: `
    @if (url && !failed()) {
      <img class="avatar" [src]="url" [alt]="name"
           [style.width.px]="size" [style.height.px]="size"
           (error)="failed.set(true)">
    } @else {
      <span class="avatar avatar--initials"
            [style.width.px]="size" [style.height.px]="size"
            [style.fontSize.px]="size * 0.4">{{ initials() }}</span>
    }
  `,
  styles: [`
    .avatar {
      border-radius: 50%;
      object-fit: cover;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: var(--color-primary-light);
      color: var(--color-primary-darker);
      font-weight: 700;
      flex-shrink: 0;
      overflow: hidden;
    }
  `]
})
export class AvatarComponent {
  @Input() url: string | null = null;
  @Input() name = '';
  @Input() size = 40;

  readonly failed = signal(false);

  readonly initials = computed(() => {
    const parts = this.name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  });
}
