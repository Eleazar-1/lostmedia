import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-logo',
  standalone: true,
  template: `
    <span class="logo" [class.logo--light]="light">
      <svg viewBox="0 0 48 48" [attr.width]="size" [attr.height]="size" aria-hidden="true">
        <rect width="48" height="48" rx="12" [attr.fill]="light ? '#ffffff' : '#0d9488'"/>
        <path d="M24 11c-6 0-11 4.8-11 10.9 0 7.4 9.3 14.6 10.3 15.3.4.3 1 .3 1.4 0C25.7 36.5 35 29.3 35 21.9 35 15.8 30 11 24 11Z"
              fill="none" [attr.stroke]="light ? '#0d9488' : '#ffffff'" stroke-width="2.6"/>
        <circle cx="24" cy="21.6" r="4.2" [attr.fill]="light ? '#0d9488' : '#ffffff'"/>
      </svg>
      @if (showText) {
        <span class="logo__text">Lost<span class="logo__accent">Media</span></span>
      }
    </span>
  `,
  styles: [`
    .logo { display: inline-flex; align-items: center; gap: 10px; }
    .logo__text {
      font-size: 1.25rem;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: var(--color-text);
    }
    .logo__accent { color: var(--color-primary); }
    .logo--light .logo__text { color: #fff; }
    .logo--light .logo__accent { color: #fff; }
  `]
})
export class LogoComponent {
  @Input() size = 36;
  @Input() showText = true;
  @Input() light = false;
}
