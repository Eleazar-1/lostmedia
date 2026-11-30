import { Component, Input } from '@angular/core';
import { ItemStatus } from '../../core/models/item.model';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span class="badge" [class]="'badge badge--' + modifier()">
      <span class="dot"></span>{{ label }}
    </span>
  `,
  styles: [`
    .dot {
      width: 7px; height: 7px; border-radius: 50%;
      background: currentColor; display: inline-block;
    }
  `]
})
export class StatusBadgeComponent {
  @Input({ required: true }) status!: ItemStatus;
  @Input({ required: true }) label!: string;

  modifier(): string {
    switch (this.status) {
      case 'AVAILABLE': return 'available';
      case 'IN_RECOVERY': return 'in-recovery';
      case 'RECOVERED': return 'recovered';
      case 'ARCHIVED': return 'archived';
      default: return 'available';
    }
  }
}
