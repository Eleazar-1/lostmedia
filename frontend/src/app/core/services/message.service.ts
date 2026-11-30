import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ConversationDetail,
  ConversationSummary,
  Message
} from '../models/message.model';

@Injectable({ providedIn: 'root' })
export class MessageService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/conversations`;

  /** Contador global de no leídos, para mostrar en la barra de navegación. */
  readonly unreadCount = signal(0);

  start(itemId: number, message: string): Observable<ConversationDetail> {
    return this.http.post<ConversationDetail>(this.base, { itemId, message });
  }

  list(): Observable<ConversationSummary[]> {
    return this.http.get<ConversationSummary[]>(this.base);
  }

  detail(id: number): Observable<ConversationDetail> {
    return this.http.get<ConversationDetail>(`${this.base}/${id}`).pipe(
      tap(() => this.refreshUnread())
    );
  }

  send(id: number, content: string): Observable<Message> {
    return this.http.post<Message>(`${this.base}/${id}/messages`, { content });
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
