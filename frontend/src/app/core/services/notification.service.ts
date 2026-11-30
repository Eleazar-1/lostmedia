import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AppNotification } from '../models/notification.model';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/notifications`;

  /** Avisos sin leer, para la campana de la barra de navegación. */
  readonly unreadCount = signal(0);

  list(): Observable<AppNotification[]> {
    return this.http.get<AppNotification[]>(this.base);
  }

  markRead(id: number): Observable<void> {
    return this.http.post<void>(`${this.base}/${id}/read`, {}).pipe(
      tap(() => this.unreadCount.update((n) => Math.max(0, n - 1)))
    );
  }

  markAllRead(): Observable<void> {
    return this.http.post<void>(`${this.base}/read-all`, {}).pipe(
      tap(() => this.unreadCount.set(0))
    );
  }

  refreshUnread(): void {
    this.http.get<{ unread: number }>(`${this.base}/unread-count`).subscribe({
      next: (res) => this.unreadCount.set(res.unread),
      error: () => this.unreadCount.set(0)
    });
  }

  resetUnread(): void {
    this.unreadCount.set(0);
  }
}
