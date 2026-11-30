import { Component, Input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ItemSummary } from '../../core/models/item.model';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';

@Component({
  selector: 'app-item-card',
  standalone: true,
  imports: [RouterLink, DatePipe, StatusBadgeComponent],
  template: `
    <a class="item-card fade-in" [routerLink]="['/items', item.id]">
      <div class="item-card__media">
        @if (item.primaryImageUrl) {
          <img [src]="item.primaryImageUrl" [alt]="item.title" loading="lazy">
        } @else {
          <div class="item-card__placeholder">
            <span class="material-symbols-outlined">imagesmode</span>
          </div>
        }
        <span class="item-card__category">{{ item.categoryLabel }}</span>
        @if (item.status !== 'AVAILABLE') {
          <span class="item-card__status">
            <app-status-badge [status]="item.status" [label]="item.statusLabel"></app-status-badge>
          </span>
        }
      </div>
      <div class="item-card__body">
        <h3 class="item-card__title">{{ item.title }}</h3>
        <p class="item-card__location">
          <span class="material-symbols-outlined">location_on</span>
          {{ item.city }}<span class="muted"> · {{ item.province }}</span>
        </p>
        <div class="item-card__foot">
          <span class="muted">{{ item.createdAt | date: 'd MMM yyyy' }}</span>
          <span class="item-card__owner">{{ item.ownerDisplayName }}</span>
        </div>
      </div>
    </a>
  `,
  styleUrl: './item-card.component.scss'
})
export class ItemCardComponent {
  @Input({ required: true }) item!: ItemSummary;
}
