import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';

import { ItemService } from '../../core/services/item.service';
import { CatalogService } from '../../core/services/catalog.service';
import { AuthService } from '../../core/services/auth.service';
import { GeocodingService } from '../../core/services/geocoding.service';
import { ToastService } from '../../core/services/toast.service';
import { ItemSummary, ItemType } from '../../core/models/item.model';
import { CatalogOption, Page } from '../../core/models/common.model';
import { CitySuggestion } from '../../core/models/geo.model';
import { ItemCardComponent } from '../../shared/item-card/item-card.component';
import { EmptyStateComponent } from '../../shared/empty-state/empty-state.component';
import { PaginationComponent } from '../../shared/pagination/pagination.component';
import { AutocompleteComponent } from '../../shared/autocomplete/autocomplete.component';
import { ResultsMapComponent } from '../../shared/results-map/results-map.component';

type View = 'grid' | 'map';

interface Filters {
  keyword: string;
  type: ItemType | '';
  city: string;
  /** Centro de la búsqueda por distancia (al elegir una ciudad o "Cerca de mí"). */
  lat: number | null;
  lon: number | null;
  radius: number;
  /** Solo objetos de los últimos N días (0 = cualquier fecha). */
  days: number;
  province: string;
  category: string;
  status: string;
  sort: string;
  page: number;
  view: View;
}

const DEFAULTS: Filters = {
  keyword: '', type: '', city: '', lat: null, lon: null, radius: 10, days: 0,
  province: '', category: '', status: '', sort: 'createdAt,desc', page: 0, view: 'grid'
};

/** Resultados por página en la cuadrícula y como máximo en el mapa. */
const GRID_PAGE_SIZE = 12;
const MAP_PAGE_SIZE = 200;

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    FormsModule, RouterLink, ItemCardComponent, EmptyStateComponent,
    PaginationComponent, AutocompleteComponent, ResultsMapComponent
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent implements OnInit {
  private readonly itemService = inject(ItemService);
  private readonly catalogService = inject(CatalogService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly isAuthenticated = this.auth.isAuthenticated;

  // Fuentes de sugerencias de los campos del buscador
  readonly itemSearch = this.itemService.suggestionOptions;
  readonly citySearch = inject(GeocodingService).cityOptions;

  readonly categories = toSignal(this.catalogService.getCategories(), { initialValue: [] as CatalogOption[] });
  readonly statuses = toSignal(this.catalogService.getStatuses(), { initialValue: [] as CatalogOption[] });

  readonly radiusOptions = [2, 5, 10, 25, 50];
  readonly dayOptions = [
    { value: 0, label: 'Cualquier fecha' },
    { value: 7, label: 'Últimos 7 días' },
    { value: 30, label: 'Últimos 30 días' },
    { value: 90, label: 'Últimos 3 meses' }
  ];
  readonly skeletons = Array.from({ length: 8 });

  readonly loading = signal(true);
  readonly locating = signal(false);
  readonly result = signal<Page<ItemSummary> | null>(null);
  readonly filters = signal<Filters>({ ...DEFAULTS });

  // Modelos de los campos del buscador (hero)
  heroKeyword = '';
  heroCity = '';
  /** Coordenadas de la ciudad elegida en el autocompletado (se pierden si se edita el texto). */
  private heroCityPoint: { lat: number; lon: number } | null = null;

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => this.applyParams(params));
  }

  private applyParams(params: Params): void {
    const num = (v: unknown) => (v != null && v !== '' && !isNaN(Number(v)) ? Number(v) : null);
    const f: Filters = {
      keyword: params['keyword'] ?? '',
      type: params['type'] === 'LOST' || params['type'] === 'FOUND' ? params['type'] : '',
      city: params['city'] ?? '',
      lat: num(params['lat']),
      lon: num(params['lon']),
      radius: num(params['radius']) ?? DEFAULTS.radius,
      days: num(params['days']) ?? 0,
      province: params['province'] ?? '',
      category: params['category'] ?? '',
      status: params['status'] ?? '',
      sort: params['sort'] ?? DEFAULTS.sort,
      page: num(params['page']) ?? 0,
      view: params['view'] === 'map' ? 'map' : 'grid'
    };
    this.filters.set(f);
    this.heroKeyword = f.keyword;
    this.heroCity = f.city;
    this.heroCityPoint = this.hasLocation(f) ? { lat: f.lat!, lon: f.lon! } : null;
    this.load(f);
  }

  private load(f: Filters): void {
    this.loading.set(true);
    const located = this.hasLocation(f);
    this.itemService.search({
      keyword: f.keyword || null,
      type: f.type || null,
      // Con coordenadas se busca por radio, y también por el nombre de la ciudad
      // (para incluir publicaciones de esa ciudad que no tengan coordenadas).
      city: f.city || null,
      lat: located ? f.lat : null,
      lon: located ? f.lon : null,
      radiusKm: located ? f.radius : null,
      fromDate: f.days > 0 ? this.daysAgo(f.days) : null,
      province: f.province || null,
      category: f.category || null,
      status: f.status || null,
      sort: f.sort,
      page: f.view === 'map' ? 0 : f.page,
      size: f.view === 'map' ? MAP_PAGE_SIZE : GRID_PAGE_SIZE
    }).subscribe({
      next: (page) => {
        this.result.set(page);
        this.loading.set(false);
      },
      error: () => {
        this.result.set(null);
        this.loading.set(false);
      }
    });
  }

  /** Navega actualizando los parámetros de búsqueda en la URL. */
  private navigate(patch: Partial<Filters>): void {
    const merged: Filters = { ...this.filters(), ...patch };
    if (!('page' in patch)) merged.page = 0;

    const q: Params = {};
    if (merged.keyword) q['keyword'] = merged.keyword;
    if (merged.type) q['type'] = merged.type;
    if (merged.city) q['city'] = merged.city;
    if (this.hasLocation(merged)) {
      q['lat'] = merged.lat!.toFixed(5);
      q['lon'] = merged.lon!.toFixed(5);
      q['radius'] = merged.radius;
    }
    if (merged.days) q['days'] = merged.days;
    if (merged.province) q['province'] = merged.province;
    if (merged.category) q['category'] = merged.category;
    if (merged.status) q['status'] = merged.status;
    if (merged.sort && merged.sort !== DEFAULTS.sort) q['sort'] = merged.sort;
    if (merged.page) q['page'] = merged.page;
    if (merged.view === 'map') q['view'] = 'map';

    this.router.navigate(['/'], { queryParams: q });
  }

  // ---------------------------------------------------------- Buscador principal
  onHeroCityChange(value: string): void {
    this.heroCity = value;
    this.heroCityPoint = null; // el texto ya no corresponde a la ciudad elegida
  }

  submitHero(): void {
    const point = this.heroCity.trim() ? this.heroCityPoint : null;
    this.navigate({
      keyword: this.heroKeyword.trim(),
      city: this.heroCity.trim(),
      lat: point?.lat ?? null,
      lon: point?.lon ?? null
    });
  }

  onHeroKeywordSelected(): void {
    this.submitHero();
  }

  onHeroCitySelected(city: CitySuggestion): void {
    this.heroCity = city.name;
    this.heroCityPoint = { lat: city.lat, lon: city.lon };
    this.submitHero();
  }

  /** Busca alrededor de la ubicación actual del navegador. */
  nearMe(): void {
    if (!('geolocation' in navigator)) {
      this.toast.error('Tu navegador no permite obtener la ubicación.');
      return;
    }
    this.locating.set(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.locating.set(false);
        this.navigate({
          city: '',
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          radius: Math.min(this.filters().radius, 5)
        });
      },
      () => {
        this.locating.set(false);
        this.toast.error('No se pudo obtener tu ubicación. Revisa los permisos del navegador.');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  }

  // ---------------------------------------------------------- Filtros
  selectType(type: ItemType | ''): void {
    this.navigate({ type });
  }

  selectCategory(category: string): void {
    this.navigate({ category: this.filters().category === category ? '' : category });
  }

  changeRadius(radius: number): void {
    this.navigate({ radius: Number(radius) });
  }

  changeDays(days: number): void {
    this.navigate({ days: Number(days) });
  }

  changeStatus(status: string): void {
    this.navigate({ status });
  }

  changeSort(sort: string): void {
    this.navigate({ sort });
  }

  changeProvince(province: string): void {
    this.navigate({ province: province.trim() });
  }

  changePage(page: number): void {
    this.navigate({ page });
  }

  setView(view: View): void {
    this.navigate({ view, page: 0 });
  }

  clearLocation(): void {
    this.navigate({ city: '', lat: null, lon: null });
  }

  clearFilters(): void {
    this.heroKeyword = '';
    this.heroCity = '';
    this.heroCityPoint = null;
    const view = this.filters().view;
    this.router.navigate(['/'], { queryParams: view === 'map' ? { view } : {} });
  }

  // ---------------------------------------------------------- Ayudas para la vista
  hasActiveFilters(): boolean {
    const f = this.filters();
    return !!(f.keyword || f.type || f.city || this.hasLocation(f) || f.days
      || f.province || f.category || f.status);
  }

  hasLocation(f: Filters = this.filters()): boolean {
    return f.lat !== null && f.lon !== null;
  }

  locationLabel(): string {
    const f = this.filters();
    return f.city || 'Tu ubicación';
  }

  /** computed: mantiene el mismo objeto mientras no cambie, para no redibujar el mapa. */
  readonly mapCenter = computed(() => {
    const f = this.filters();
    return this.hasLocation(f) ? { lat: f.lat!, lng: f.lon! } : null;
  });

  resultsTitle(): string {
    switch (this.filters().type) {
      case 'LOST': return 'Objetos que se están buscando';
      case 'FOUND': return 'Objetos encontrados';
      default: return 'Publicaciones recientes';
    }
  }

  private daysAgo(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString().slice(0, 10);
  }
}
