import {
  Component, EventEmitter, Input, OnInit, Output, signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, debounceTime, distinctUntilChanged, of, switchMap, tap } from 'rxjs';
import { AutocompleteOption } from '../../core/models/common.model';

let nextId = 0;

/**
 * Campo de texto con lista de sugerencias.
 * Las sugerencias se obtienen con la función `search` (normalmente una llamada a una API).
 * Se puede usar con ratón o teclado: ↑/↓ para moverse, Enter para elegir y Esc para cerrar.
 * Si se pulsa Enter sin ninguna sugerencia marcada, el formulario se envía con el texto escrito.
 */
@Component({
  selector: 'app-autocomplete',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="ac" [class.ac--bare]="bare">
      @if (icon) {
        <span class="material-symbols-outlined ac__icon">{{ icon }}</span>
      }
      <input
        [class]="bare ? 'ac__input' : 'input'"
        [class.is-invalid]="invalid"
        type="text"
        [attr.id]="inputId ?? null"
        [placeholder]="placeholder"
        [ngModel]="value"
        [ngModelOptions]="{ standalone: true }"
        (ngModelChange)="onInput($event)"
        (keydown)="onKeydown($event)"
        (focus)="onFocus()"
        (blur)="onBlur()"
        autocomplete="off"
        role="combobox"
        aria-autocomplete="list"
        [attr.aria-expanded]="isOpen()"
        [attr.aria-controls]="listId"
        [attr.aria-activedescendant]="active() >= 0 ? listId + '-' + active() : null"
        [attr.aria-label]="placeholder">

      @if (loading()) { <span class="ac__spin"></span> }

      @if (isOpen()) {
        <ul class="ac__list" role="listbox" [id]="listId">
          @for (s of suggestions(); track $index) {
            <li class="ac__item" role="option" [id]="listId + '-' + $index"
                [class.ac__item--active]="$index === active()"
                [attr.aria-selected]="$index === active()"
                (mouseenter)="active.set($index)"
                (mousedown)="$event.preventDefault(); choose(s)">
              <span class="material-symbols-outlined">{{ s.icon || itemIcon }}</span>
              <span class="ac__text">
                <strong>{{ s.label }}</strong>
                @if (s.detail) { <span class="muted"> · {{ s.detail }}</span> }
              </span>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styleUrl: './autocomplete.component.scss'
})
export class AutocompleteComponent<T = unknown> implements OnInit {
  @Input() value = '';
  @Input() placeholder = '';
  /** Sin borde ni fondo, para integrarlo dentro de otra barra de búsqueda. */
  @Input() bare = false;
  /** Icono a la izquierda del campo. */
  @Input() icon = '';
  /** Icono por defecto de cada sugerencia. */
  @Input() itemIcon = 'search';
  @Input() invalid = false;
  @Input() inputId?: string;
  /** Mínimo de caracteres para buscar. */
  @Input() minLength = 2;
  @Input({ required: true }) search!: (query: string) => Observable<AutocompleteOption<T>[]>;

  @Output() valueChange = new EventEmitter<string>();
  @Output() selected = new EventEmitter<T>();

  readonly suggestions = signal<AutocompleteOption<T>[]>([]);
  readonly open = signal(false);
  readonly loading = signal(false);
  readonly active = signal(-1);
  readonly listId = `ac-list-${nextId++}`;

  private readonly query$ = new Subject<string>();

  constructor() {
    this.query$.pipe(
      debounceTime(250),
      distinctUntilChanged(),
      tap((q) => this.loading.set(q.trim().length >= this.minLength)),
      switchMap((q) => q.trim().length >= this.minLength ? this.search(q.trim()) : of([])),
      takeUntilDestroyed()
    ).subscribe((list) => {
      this.suggestions.set(list);
      this.loading.set(false);
      this.active.set(-1);
      this.open.set(list.length > 0);
    });
  }

  ngOnInit(): void {
    if (!this.search) {
      throw new Error('app-autocomplete necesita la entrada [search]');
    }
  }

  isOpen(): boolean {
    return this.open() && this.suggestions().length > 0;
  }

  onInput(v: string): void {
    this.value = v;
    this.valueChange.emit(v);
    this.query$.next(v);
  }

  onKeydown(event: KeyboardEvent): void {
    const count = this.suggestions().length;
    switch (event.key) {
      case 'ArrowDown':
        if (count === 0) return;
        event.preventDefault();
        if (!this.open()) { this.open.set(true); return; }
        this.active.set((this.active() + 1) % count);
        break;
      case 'ArrowUp':
        if (!this.isOpen()) return;
        event.preventDefault();
        this.active.set(this.active() <= 0 ? count - 1 : this.active() - 1);
        break;
      case 'Enter':
        if (this.isOpen() && this.active() >= 0) {
          event.preventDefault();
          this.choose(this.suggestions()[this.active()]);
        } else {
          this.open.set(false);
        }
        break;
      case 'Escape':
        if (this.isOpen()) {
          event.preventDefault();
          this.open.set(false);
        }
        break;
      case 'Tab':
        this.open.set(false);
        break;
    }
  }

  onFocus(): void {
    if (this.suggestions().length > 0) {
      this.open.set(true);
    }
  }

  onBlur(): void {
    this.open.set(false);
    this.active.set(-1);
  }

  choose(s: AutocompleteOption<T>): void {
    this.value = s.label;
    this.valueChange.emit(s.label);
    this.selected.emit(s.data);
    this.open.set(false);
    this.active.set(-1);
    this.suggestions.set([]);
  }
}
