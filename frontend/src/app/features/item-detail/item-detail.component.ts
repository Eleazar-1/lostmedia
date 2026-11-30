import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { ItemService } from '../../core/services/item.service';
import { MessageService } from '../../core/services/message.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { ItemDetail, ItemStatus, ItemSummary } from '../../core/models/item.model';
import { apiErrorMessage } from '../../core/utils/api-error';

import { StatusBadgeComponent } from '../../shared/status-badge/status-badge.component';
import { AvatarComponent } from '../../shared/avatar/avatar.component';
import { SpinnerComponent } from '../../shared/spinner/spinner.component';
import { ItemCardComponent } from '../../shared/item-card/item-card.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { LocationMapComponent } from '../../shared/location-map/location-map.component';
import { categoryIcon } from '../../core/utils/category-icon';

@Component({
  selector: 'app-item-detail',
  standalone: true,
  imports: [
    DatePipe, FormsModule, RouterLink, StatusBadgeComponent, AvatarComponent,
    SpinnerComponent, ItemCardComponent, ConfirmDialogComponent, LocationMapComponent
  ],
  templateUrl: './item-detail.component.html',
  styleUrl: './item-detail.component.scss'
})
export class ItemDetailComponent implements OnInit {
  private readonly itemService = inject(ItemService);
  private readonly messageService = inject(MessageService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly item = signal<ItemDetail | null>(null);
  readonly related = signal<ItemSummary[]>([]);
  readonly matches = signal<ItemSummary[]>([]);
  readonly icon = categoryIcon;
  readonly activeImage = signal(0);

  readonly contactOpen = signal(false);
  readonly contactMessage = signal('');
  readonly sending = signal(false);

  readonly deleteOpen = signal(false);

  readonly statusOptions: { value: ItemStatus; label: string }[] = [
    { value: 'AVAILABLE', label: 'Disponible' },
    { value: 'IN_RECOVERY', label: 'En proceso de recuperación' },
    { value: 'RECOVERED', label: 'Recuperado' },
    { value: 'ARCHIVED', label: 'Archivado' }
  ];

  readonly isOwner = computed(() => {
    const user = this.auth.currentUser();
    const item = this.item();
    return !!user && !!item && user.id === item.owner.id;
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      if (!id) {
        this.notFound.set(true);
        this.loading.set(false);
        return;
      }
      this.loadItem(id);
    });
  }

  private loadItem(id: number): void {
    this.loading.set(true);
    this.notFound.set(false);
    this.activeImage.set(0);
    this.itemService.getById(id).subscribe({
      next: (item) => {
        this.item.set(item);
        this.loading.set(false);
        this.loadRelated(id);
        this.loadMatches(id);
      },
      error: () => {
        this.notFound.set(true);
        this.loading.set(false);
      }
    });
  }

  private loadRelated(id: number): void {
    this.itemService.related(id).subscribe({
      next: (items) => this.related.set(items),
      error: () => this.related.set([])
    });
  }

  private loadMatches(id: number): void {
    this.matches.set([]);
    this.itemService.matches(id).subscribe({
      next: (items) => {
        this.matches.set(items);
        // Si se llega desde un aviso (#coincidencias), baja hasta la sección
        if (items.length > 0 && this.route.snapshot.fragment === 'coincidencias') {
          setTimeout(() => document.getElementById('coincidencias')?.scrollIntoView({ behavior: 'smooth' }), 100);
        }
      },
      error: () => this.matches.set([])
    });
  }

  selectImage(index: number): void {
    this.activeImage.set(index);
  }

  // ---------------------------------------------------------- Contacto
  openContact(): void {
    if (!this.auth.isAuthenticated()) {
      this.toast.info('Inicia sesión para contactar con el autor de la publicación.');
      this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }
    this.contactMessage.set('');
    this.contactOpen.set(true);
  }

  sendContact(): void {
    const message = this.contactMessage().trim();
    const item = this.item();
    if (!message || !item) return;
    this.sending.set(true);
    this.messageService.start(item.id, message).subscribe({
      next: (conversation) => {
        this.sending.set(false);
        this.contactOpen.set(false);
        this.toast.success('Mensaje enviado. Puedes seguir la conversación en tus mensajes.');
        this.router.navigate(['/messages', conversation.id]);
      },
      error: (err) => {
        this.sending.set(false);
        this.toast.error(apiErrorMessage(err, 'No se pudo enviar el mensaje'));
      }
    });
  }

  // ---------------------------------------------------------- Propietario
  changeStatus(status: ItemStatus): void {
    const item = this.item();
    if (!item || item.status === status) return;
    this.itemService.updateStatus(item.id, status).subscribe({
      next: (updated) => {
        this.item.set(updated);
        this.toast.success('Estado actualizado.');
      },
      error: (err) => this.toast.error(apiErrorMessage(err, 'No se pudo cambiar el estado'))
    });
  }

  confirmDelete(): void {
    const item = this.item();
    if (!item) return;
    this.itemService.delete(item.id).subscribe({
      next: () => {
        this.deleteOpen.set(false);
        this.toast.success('Publicación eliminada.');
        this.router.navigate(['/profile']);
      },
      error: (err) => {
        this.deleteOpen.set(false);
        this.toast.error(apiErrorMessage(err, 'No se pudo eliminar la publicación'));
      }
    });
  }
}
