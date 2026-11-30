import {
  Component, EventEmitter, Input, OnInit, Output, inject, signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged, switchMap, tap } from 'rxjs';
import { GeocodingService } from '../../core/services/geocoding.service';
import { CitySuggestion } from '../../core/models/geo.model';

@Component({
  selector: 'app-city-autocomplete',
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
        [placeholder]="placeholder"
        [ngModel]="value"
        (ngModelChange)="onInput($event)"
        (focus)="onFocus()"
        (blur)="onBlur()"
        autocomplete="off"
        [attr.aria-label]="placeholder">

      @if (loading()) { <span class="ac__spin"></span> }

      @if (open() && suggestions().length > 0) {
        <ul class="ac__list">
          @for (s of suggestions(); track s.lat + ':' + s.lon) {
            <li class="ac__item" (mousedown)="choose(s)">
              <span class="material-symbols-outlined">location_on</span>
              <span class="ac__text">
                <strong>{{ s.name }}</strong>
                @if (s.province) { <span class="muted"> · {{ s.province }}</span> }
                @if (s.country) { <span class="muted">, {{ s.country }}</span> }
              </span>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styleUrl: './city-autocomplete.component.scss'
})
export class CityAutocompleteComponent implements OnInit {
  private readonly geo = inject(GeocodingService);

  @Input() value = '';
  @Input() placeholder = 'Ciudad';
  @Input() bare = false;
  @Input() icon = '';
  @Input() invalid = false;

  @Output() valueChange = new EventEmitter<string>();
  @Output() selected = new EventEmitter<CitySuggestion>();

  readonly suggestions = signal<CitySuggestion[]>([]);
  readonly open = signal(false);
  readonly loading = signal(false);

  private readonly query$ = new Subject<string>();

  ngOnInit(): void {
    this.query$.pipe(
      debounceTime(250),
      distinctUntilChanged(),
      tap(() => this.loading.set(true)),
      switchMap((q) => this.geo.searchCities(q)),
      takeUntilDestroyed()
    ).subscribe((list) => {
      this.suggestions.set(list);
      this.loading.set(false);
      this.open.set(list.length > 0);
    });
  }

  onInput(v: string): void {
    this.value = v;
    this.valueChange.emit(v);
    this.query$.next(v);
  }

  onFocus(): void {
    if (this.suggestions().length > 0) {
      this.open.set(true);
    }
  }

  onBlur(): void {
    setTimeout(() => this.open.set(false), 150);
  }

  choose(s: CitySuggestion): void {
    this.value = s.name;
    this.valueChange.emit(s.name);
    this.selected.emit(s);
    this.open.set(false);
    this.suggestions.set([]);
  }
}
