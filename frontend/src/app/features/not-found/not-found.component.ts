import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="container page nf">
      <div class="nf__code">404</div>
      <h1>No encontramos esta página</h1>
      <p class="muted">Puede que el enlace haya cambiado o que la publicación ya no exista.</p>
      <a routerLink="/" class="btn btn-primary btn-lg">
        <span class="material-symbols-outlined">home</span> Volver al inicio
      </a>
    </div>
  `,
  styles: [`
    .nf { text-align: center; display: flex; flex-direction: column; align-items: center; padding-top: 80px; }
    .nf__code {
      font-size: 6rem; font-weight: 800; line-height: 1;
      color: var(--color-primary); letter-spacing: -0.04em;
    }
    .nf h1 { margin-top: 10px; }
    .nf p { margin-bottom: 24px; }
  `]
})
export class NotFoundComponent {}
