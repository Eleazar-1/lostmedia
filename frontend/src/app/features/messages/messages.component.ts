import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { MessageService } from '../../core/services/message.service';
import { ToastService } from '../../core/services/toast.service';
import { ConversationDetail, ConversationSummary } from '../../core/models/message.model';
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

  ngOnInit(): void {
    this.loadList();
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
