import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-pagination',
  standalone: true,
  template: `
    @if (totalPages > 1) {
      <nav class="pagination" aria-label="Paginación">
        <button class="pagination__btn" [disabled]="page === 0" (click)="go(page - 1)">
          <span class="material-symbols-outlined">chevron_left</span>
        </button>

        @for (p of pages(); track p) {
          @if (p === -1) {
            <span class="pagination__dots">…</span>
          } @else {
            <button class="pagination__btn" [class.pagination__btn--active]="p === page"
                    (click)="go(p)">{{ p + 1 }}</button>
          }
        }

        <button class="pagination__btn" [disabled]="page >= totalPages - 1" (click)="go(page + 1)">
          <span class="material-symbols-outlined">chevron_right</span>
        </button>
      </nav>
    }
  `,
  styles: [`
    .pagination { display: flex; justify-content: center; gap: 6px; margin-top: 32px; flex-wrap: wrap; }
    .pagination__btn {
      min-width: 40px; height: 40px;
      display: inline-flex; align-items: center; justify-content: center;
      border: 1px solid var(--color-border);
      background: var(--color-surface);
      border-radius: var(--radius-sm);
      cursor: pointer;
      font-family: inherit; font-weight: 600; font-size: 0.9rem;
      color: var(--color-text);
      transition: all 0.15s;
    }
    .pagination__btn:hover:not(:disabled) { border-color: var(--color-primary); color: var(--color-primary-dark); }
    .pagination__btn--active {
      background: var(--color-primary); border-color: var(--color-primary); color: #fff;
    }
    .pagination__btn:disabled { opacity: 0.4; cursor: not-allowed; }
    .pagination__btn .material-symbols-outlined { font-size: 20px; }
    .pagination__dots { display: inline-flex; align-items: center; padding: 0 4px; color: var(--color-text-muted); }
  `]
})
export class PaginationComponent {
  @Input({ required: true }) page = 0;
  @Input({ required: true }) totalPages = 0;
  @Output() pageChange = new EventEmitter<number>();

  go(p: number): void {
    if (p < 0 || p >= this.totalPages || p === this.page) return;
    this.pageChange.emit(p);
  }

  pages(): number[] {
    const total = this.totalPages;
    const current = this.page;
    const result: number[] = [];
    const window = 1;
    for (let i = 0; i < total; i++) {
      if (i === 0 || i === total - 1 || (i >= current - window && i <= current + window)) {
        result.push(i);
      } else if (result[result.length - 1] !== -1) {
        result.push(-1);
      }
    }
    return result;
  }
}
