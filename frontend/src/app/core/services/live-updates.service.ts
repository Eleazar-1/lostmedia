import { DestroyRef, Injectable, effect, inject, untracked } from '@angular/core';
import { Subscription, fromEvent, interval, filter, merge } from 'rxjs';
import { AuthService } from './auth.service';
import { MessageService } from './message.service';
import { NotificationService } from './notification.service';

/**
 * Mantiene al día los contadores de mensajes y avisos sin leer mientras hay sesión:
 * consulta el servidor cada {@link LiveUpdatesService.INTERVAL_MS} ms (solo con la pestaña
 * visible) y en cuanto el usuario vuelve a la pestaña.
 */
@Injectable({ providedIn: 'root' })
export class LiveUpdatesService {
  static readonly INTERVAL_MS = 20_000;

  private readonly auth = inject(AuthService);
  private readonly messages = inject(MessageService);
  private readonly notifications = inject(NotificationService);
  private subscription?: Subscription;

  constructor() {
    effect(() => {
      const loggedIn = this.auth.isAuthenticated();
      // untracked: el efecto solo depende de la sesión; lo de dentro escribe otras señales.
      untracked(() => {
        if (loggedIn) {
          this.start();
        } else {
          this.stop();
          this.messages.resetUnread();
          this.notifications.resetUnread();
        }
      });
    });
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  /** Consulta inmediata (p. ej. justo después de iniciar sesión). */
  refreshNow(): void {
    this.messages.refreshUnread();
    this.notifications.refreshUnread();
  }

  private start(): void {
    if (this.subscription) return;
    this.refreshNow();
    const visible = () => document.visibilityState === 'visible';
    this.subscription = merge(
      interval(LiveUpdatesService.INTERVAL_MS).pipe(filter(visible)),
      fromEvent(document, 'visibilitychange').pipe(filter(visible))
    ).subscribe(() => this.refreshNow());
  }

  private stop(): void {
    this.subscription?.unsubscribe();
    this.subscription = undefined;
  }
}
