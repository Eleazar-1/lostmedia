import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LogoComponent } from '../logo/logo.component';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink, LogoComponent],
  template: `
    <footer class="footer">
      <div class="container footer__grid">
        <div class="footer__brand">
          <app-logo></app-logo>
          <p class="muted">Lo perdido puede volver a encontrarse.</p>
        </div>
        <div class="footer__links">
          <a routerLink="/">Explorar objetos</a>
          <a routerLink="/items/new">Publicar un hallazgo</a>
          <a routerLink="/register">Crear cuenta</a>
        </div>
        <div class="footer__note">
          <h4>Consejo de seguridad</h4>
          <p class="muted">
            Realiza siempre la entrega de los objetos en un lugar público y seguro.
            Nunca compartas datos personales sensibles.
          </p>
        </div>
      </div>
      <div class="footer__bottom">
        <div class="container">
          <span class="muted">© {{ year }} LostMedia · Proyecto educativo</span>
        </div>
      </div>
    </footer>
  `,
  styles: [`
    .footer {
      background: var(--color-surface);
      border-top: 1px solid var(--color-border);
      margin-top: 0;
    }
    .footer__grid {
      display: grid;
      grid-template-columns: 1.4fr 1fr 1.4fr;
      gap: 32px;
      padding: 40px 20px 28px;
    }
    .footer__brand p { margin-top: 10px; max-width: 240px; }
    .footer__links { display: flex; flex-direction: column; gap: 10px; }
    .footer__links a { color: var(--color-text-soft); font-weight: 500; }
    .footer__note h4 { font-size: 0.95rem; }
    .footer__note p { max-width: 320px; font-size: 0.9rem; }
    .footer__bottom {
      border-top: 1px solid var(--color-border);
      padding: 16px 0;
      font-size: 0.85rem;
    }
    @media (max-width: 760px) {
      .footer__grid { grid-template-columns: 1fr; gap: 24px; }
    }
  `]
})
export class FooterComponent {
  readonly year = new Date().getFullYear();
}
