import { Component, ElementRef, EventEmitter, HostListener, Output, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { NotificationService } from '../../core/services/notification.service';
import { AppNotification } from '../../core/models/notification.model';
import { categoryIcon } from '../../core/utils/category-icon';

/**
 * Campana de avisos de la barra de navegación: muestra cuántos hay sin leer y,
 * al pulsarla, la lista de los últimos avisos (posibles coincidencias).
 */
@Component({
  selector: 'app-notification-bell',
  standalone: true,
  imports: [DatePipe],
  template: `
    <button type="button" class="bell" (click)="toggle()" [class.bell--open]="open()"
            [attr.aria-expanded]="open()" aria-haspopup="true"
            [attr.aria-label]="'Avisos' + (unread() ? ', ' + unread() + ' sin leer' : '')">
      <span class="material-symbols-outlined">notifications</span>
      @if (unread() > 0) {
        <span class="bell__badge">{{ unread() > 99 ? '99+' : unread() }}</span>
      }
    </button>

    @if (open()) {
      <div class="panel fade-in" role="dialog" aria-label="Avisos">
        <div class="panel__head">
          <strong>Avisos</strong>
          @if (unread() > 0) {
            <button type="button" class="panel__all" (click)="markAll()">Marcar todo como leído</button>
          }
        </div>

        @if (loading()) {
          <p class="panel__empty">Cargando…</p>
        } @else if (items().length === 0) {
          <div class="panel__empty">
            <span class="material-symbols-outlined">notifications_off</span>
            <p>No tienes avisos. Te avisaremos cuando alguien publique un objeto que coincida con los tuyos.</p>
          </div>
        } @else {
          <ul class="panel__list">
            @for (n of items(); track n.id) {
              <li>
                <button type="button" class="notif" [class.notif--unread]="!n.read" (click)="openNotification(n)">
                  <span class="notif__icon" [class.notif__icon--lost]="n.item.type === 'LOST'">
                    <span class="material-symbols-outlined">{{ icon(n.item.category) }}</span>
                  </span>
                  <span class="notif__text">
                    @if (n.item.type === 'FOUND') {
                      Alguien ha encontrado <strong>{{ n.item.title }}</strong> en {{ n.item.city }}.
                      ¿Será tu «{{ n.relatedItemTitle }}»?
                    } @else {
                      Alguien busca <strong>{{ n.item.title }}</strong> en {{ n.item.city }}.
                      ¿Es lo que encontraste («{{ n.relatedItemTitle }}»)?
                    }
                    <small>{{ n.createdAt | date: 'd MMM, HH:mm' }}</small>
                  </span>
                </button>
              </li>
            }
          </ul>
        }
      </div>
    }
  `,
  styleUrl: './notification-bell.component.scss'
})
export class NotificationBellComponent {
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);

  /** Se emite al navegar desde un aviso (para cerrar el menú móvil). */
  @Output() navigated = new EventEmitter<void>();

  readonly unread = this.notifications.unreadCount;
  readonly open = signal(false);
  readonly loading = signal(false);
  readonly items = signal<AppNotification[]>([]);
  readonly icon = categoryIcon;

  toggle(): void {
    this.open.update((v) => !v);
    if (this.open()) {
      this.load();
    }
  }

  private load(): void {
    this.loading.set(true);
    this.notifications.list().subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.items.set([]);
        this.loading.set(false);
      }
    });
  }

  markAll(): void {
    this.notifications.markAllRead().subscribe(() =>
      this.items.update((list) => list.map((n) => ({ ...n, read: true }))));
  }

  /** Abre la publicación que ha provocado el aviso, que es la que interesa al usuario. */
  openNotification(n: AppNotification): void {
    if (!n.read) {
      this.notifications.markRead(n.id).subscribe();
    }
    this.open.set(false);
    this.navigated.emit();
    this.router.navigate(['/items', n.item.id]);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.open.set(false);
  }
}
