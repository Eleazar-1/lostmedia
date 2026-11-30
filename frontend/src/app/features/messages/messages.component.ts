import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, interval } from 'rxjs';
import { DatePipe, formatDate } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { MessageService } from '../../core/services/message.service';
import { ToastService } from '../../core/services/toast.service';
import { ConversationDetail, ConversationSummary, Message } from '../../core/models/message.model';
import { apiErrorMessage } from '../../core/utils/api-error';

import { AvatarComponent } from '../../shared/avatar/avatar.component';
import { SpinnerComponent } from '../../shared/spinner/spinner.component';
import { EmptyStateComponent } from '../../shared/empty-state/empty-state.component';

@Component({
  selector: 'app-messages',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, AvatarComponent, SpinnerComponent, EmptyStateComponent],
  templateUrl: './messages.component.html',
  styleUrl: './messages.component.scss'
})
export class MessagesComponent implements OnInit {
  private readonly messageService = inject(MessageService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly loadingList = signal(true);
  readonly loadingThread = signal(false);
  readonly conversations = signal<ConversationSummary[]>([]);
  readonly selected = signal<ConversationDetail | null>(null);
  readonly sending = signal(false);

  draft = '';

  /** Cada cuánto se buscan mensajes nuevos mientras la página está abierta. */
  private static readonly POLL_MS = 8000;
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.loadList();
    // Mensajes nuevos sin recargar: solo con la pestaña visible.
    interval(MessagesComponent.POLL_MS).pipe(
      filter(() => document.visibilityState === 'visible'),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(() => this.poll());
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (id) {
        this.openConversation(Number(id));
      } else {
        this.selected.set(null);
      }
    });
  }

  private loadList(): void {
    this.loadingList.set(true);
    this.messageService.list().subscribe({
      next: (list) => {
        this.conversations.set(list);
        this.loadingList.set(false);
      },
      error: () => {
        this.conversations.set([]);
        this.loadingList.set(false);
      }
    });
  }

  select(conversation: ConversationSummary): void {
    this.router.navigate(['/messages', conversation.id]);
  }

  backToList(): void {
    this.router.navigate(['/messages']);
  }

  private openConversation(id: number): void {
    this.loadingThread.set(true);
    this.messageService.detail(id).subscribe({
      next: (detail) => {
        this.selected.set(detail);
        this.loadingThread.set(false);
        // Marca como leídos en la lista
        this.conversations.update((list) =>
          list.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c)));
        setTimeout(() => this.scrollToBottom(), 50);
      },
      error: (err) => {
        this.loadingThread.set(false);
        this.toast.error(apiErrorMessage(err, 'No se pudo abrir la conversación'));
        this.router.navigate(['/messages']);
      }
    });
  }

  /** Actualiza la lista y la conversación abierta sin mostrar indicadores de carga. */
  private poll(): void {
    this.messageService.list().subscribe({
      next: (list) => {
        const openId = this.selected()?.id;
        this.conversations.set(list.map((c) => (c.id === openId ? { ...c, unreadCount: 0 } : c)));
      }
    });

    const current = this.selected();
    if (!current || this.sending()) return;
    this.messageService.detail(current.id).subscribe({
      next: (detail) => {
        // Solo si siguen en la misma conversación y hay cambios (mensajes nuevos o leídos)
        if (this.selected()?.id !== detail.id
          || this.signature(detail.messages) === this.signature(current.messages)) return;
        const hasNew = detail.messages.length !== current.messages.length;
        const box = document.querySelector('.thread__messages');
        const atBottom = !box || box.scrollHeight - box.scrollTop - box.clientHeight < 80;
        this.selected.set(detail);
        if (hasNew && atBottom) setTimeout(() => this.scrollToBottom(), 50);
      }
    });
  }

  /** Resumen de los mensajes (id + leído) para detectar cambios en el refresco. */
  private signature(messages: Message[]): string {
    return messages.map((m) => `${m.id}:${m.readAt ? 1 : 0}`).join(',');
  }

  // ---------------------------------------------------------- Ayudas para la vista
  /** Id de mi último mensaje si el otro ya lo ha leído (para mostrar "Visto" debajo). */
  lastSeenMineId(messages: Message[]): number | null {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].mine) return messages[i].readAt ? messages[i].id : null;
    }
    return null;
  }

  sameDay(a: string, b: string): boolean {
    return new Date(a).toDateString() === new Date(b).toDateString();
  }

  dayLabel(iso: string): string {
    const d = new Date(iso);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    if (d.toDateString() === today.toDateString()) return 'Hoy';
    if (d.toDateString() === yesterday.toDateString()) return 'Ayer';
    return formatDate(d, d.getFullYear() === today.getFullYear() ? "EEEE d 'de' MMMM" : "d 'de' MMMM 'de' yyyy", 'es');
  }

  fullDate(iso: string): string {
    return formatDate(iso, "d 'de' MMMM, HH:mm", 'es');
  }

  seenLabel(iso: string): string {
    const d = new Date(iso);
    const time = formatDate(d, 'HH:mm', 'es');
    return new Date().toDateString() === d.toDateString()
      ? `a las ${time}`
      : `el ${formatDate(d, "d 'de' MMMM", 'es')} a las ${time}`;
  }

  sendMessage(): void {
    const content = this.draft.trim();
    const current = this.selected();
    if (!content || !current) return;
    this.sending.set(true);
    this.messageService.send(current.id, content).subscribe({
      next: (message) => {
        this.selected.update((c) => c ? { ...c, messages: [...c.messages, message] } : c);
        this.draft = '';
        this.sending.set(false);
        this.updateListPreview(current.id, content);
        setTimeout(() => this.scrollToBottom(), 50);
      },
      error: (err) => {
        this.sending.set(false);
        this.toast.error(apiErrorMessage(err, 'No se pudo enviar el mensaje'));
      }
    });
  }

  private updateListPreview(conversationId: number, lastMessage: string): void {
    this.conversations.update((list) =>
      list.map((c) =>
        c.id === conversationId
          ? { ...c, lastMessage, lastMessageAt: new Date().toISOString() }
          : c));
  }

  private scrollToBottom(): void {
    const el = document.querySelector('.thread__messages');
    if (el) el.scrollTop = el.scrollHeight;
  }
}
