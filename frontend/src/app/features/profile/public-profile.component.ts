import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { UserService } from '../../core/services/user.service';
import { ItemService } from '../../core/services/item.service';
import { PublicUser } from '../../core/models/user.model';
import { ItemSummary } from '../../core/models/item.model';
import { Page } from '../../core/models/common.model';

import { AvatarComponent } from '../../shared/avatar/avatar.component';
import { ItemCardComponent } from '../../shared/item-card/item-card.component';
import { SpinnerComponent } from '../../shared/spinner/spinner.component';
import { EmptyStateComponent } from '../../shared/empty-state/empty-state.component';
import { PaginationComponent } from '../../shared/pagination/pagination.component';

@Component({
  selector: 'app-public-profile',
  standalone: true,
  imports: [
    DatePipe, RouterLink, AvatarComponent, ItemCardComponent,
    SpinnerComponent, EmptyStateComponent, PaginationComponent
  ],
  template: `
    @if (loading()) {
      <div class="container page"><app-spinner label="Cargando perfil…" [padding]="70"></app-spinner></div>
    } @else if (notFound()) {
      <div class="container page" style="text-align:center;padding-top:60px;">
        <h1>Usuario no encontrado</h1>
        <a routerLink="/" class="btn btn-primary">Volver al inicio</a>
      </div>
    }
    @if (user(); as u) {
      <div class="container page">
        <div class="pub-head card">
          <app-avatar [url]="u.avatarUrl" [name]="u.displayName" [size]="88"></app-avatar>
          <div class="pub-head__info">
            <h1>{{ u.displayName }}</h1>
            <p class="muted">&#64;{{ u.username }} · Miembro desde {{ u.createdAt | date: "MMMM 'de' yyyy" }}</p>
            @if (u.bio) { <p class="pub-head__bio">{{ u.bio }}</p> }
            <div class="pub-head__stats">
              <span><strong>{{ u.publishedCount }}</strong> publicaciones</span>
              <span><strong>{{ u.recoveredCount }}</strong> recuperados</span>
            </div>
          </div>
        </div>

        <h2 class="section-title">
          <span class="material-symbols-outlined">inventory_2</span>
          Objetos publicados por {{ u.displayName }}
        </h2>

        @if (itemsPage() && itemsPage()!.content.length > 0) {
          <div class="grid">
            @for (item of itemsPage()!.content; track item.id) {
              <app-item-card [item]="item"></app-item-card>
            }
          </div>
          <app-pagination [page]="itemsPage()!.page" [totalPages]="itemsPage()!.totalPages"
                          (pageChange)="loadItems($event)"></app-pagination>
        } @else {
          <app-empty-state icon="inventory_2" title="Este usuario aún no tiene publicaciones">
          </app-empty-state>
        }
      </div>
    }
  `,
  styles: [`
    .pub-head { display: flex; gap: 22px; padding: 24px 26px; margin-bottom: 28px; align-items: center; }
    .pub-head__info h1 { font-size: 1.5rem; margin-bottom: 2px; }
    .pub-head__bio { margin-top: 8px; color: var(--color-text-soft); }
    .pub-head__stats { display: flex; gap: 20px; margin-top: 12px; font-size: 0.9rem; color: var(--color-text-soft); }
    .pub-head__stats strong { color: var(--color-text); font-size: 1.05rem; }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 20px;
      margin-top: 16px;
    }
    @media (max-width: 620px) { .pub-head { flex-direction: column; text-align: center; } .pub-head__stats { justify-content: center; } }
  `]
})
export class PublicProfileComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly itemService = inject(ItemService);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly user = signal<PublicUser | null>(null);
  readonly itemsPage = signal<Page<ItemSummary> | null>(null);

  private userId = 0;

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.userId = Number(params.get('id'));
      this.loadProfile();
    });
  }

  private loadProfile(): void {
    this.loading.set(true);
    this.notFound.set(false);
    this.userService.getPublicProfile(this.userId).subscribe({
      next: (user) => {
        this.user.set(user);
        this.loading.set(false);
        this.loadItems(0);
      },
      error: () => {
        this.notFound.set(true);
        this.loading.set(false);
      }
    });
  }

  loadItems(page: number): void {
    this.itemService.userItems(this.userId, page).subscribe({
      next: (res) => this.itemsPage.set(res),
      error: () => this.itemsPage.set(null)
    });
  }
}
