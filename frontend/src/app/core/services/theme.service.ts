import { Injectable, computed, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

/**
 * Tema claro/oscuro. Si el usuario no ha elegido, se sigue la preferencia del sistema.
 * La elección se guarda en el navegador y se aplica con el atributo data-theme de <html>
 * (los colores están definidos en styles.scss).
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private static readonly KEY = 'lostmedia-theme';

  private readonly media = window.matchMedia('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(this.media.matches);
  private readonly chosen = signal<Theme | null>(this.read());

  readonly theme = computed<Theme>(() => this.chosen() ?? (this.systemDark() ? 'dark' : 'light'));

  constructor() {
    this.media.addEventListener('change', (e) => this.systemDark.set(e.matches));
    this.apply(this.chosen());
  }

  toggle(): void {
    const next: Theme = this.theme() === 'dark' ? 'light' : 'dark';
    this.chosen.set(next);
    this.apply(next);
    try {
      localStorage.setItem(ThemeService.KEY, next);
    } catch {
      // Sin almacenamiento (modo privado): el cambio dura hasta recargar.
    }
  }

  private apply(theme: Theme | null): void {
    const root = document.documentElement;
    if (theme) {
      root.setAttribute('data-theme', theme);
    } else {
      root.removeAttribute('data-theme');
    }
  }

  private read(): Theme | null {
    try {
      const v = localStorage.getItem(ThemeService.KEY);
      return v === 'light' || v === 'dark' ? v : null;
    } catch {
      return null;
    }
  }
}
