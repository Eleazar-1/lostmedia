import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';

import { ItemService } from '../../core/services/item.service';
import { CatalogService } from '../../core/services/catalog.service';
import { AuthService } from '../../core/services/auth.service';
import { ItemSummary } from '../../core/models/item.model';
import { CatalogOption, Page } from '../../core/models/common.model';
import { CitySuggestion } from '../../core/models/geo.model';
import { ItemCardComponent } from '../../shared/item-card/item-card.component';
import { EmptyStateComponent } from '../../shared/empty-state/empty-state.component';
import { SpinnerComponent } from '../../shared/spinner/spinner.component';
import { PaginationComponent } from '../../shared/pagination/pagination.component';
import { CityAutocompleteComponent } from '../../shared/city-autocomplete/city-autocomplete.component';

interface Filters {
  keyword: string;
  city: string;
  province: string;
  category: string;
  status: string;
  sort: string;
  page: number;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    FormsModule, RouterLink, ItemCardComponent, EmptyStateComponent,
    SpinnerComponent, PaginationComponent, CityAutocompleteComponent
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent implements OnInit {
  private readonly itemService = inject(ItemService);
  private readonly catalogService = inject(CatalogService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly isAuthenticated = this.auth.isAuthenticated;

  readonly categories = toSignal(this.catalogService.getCategories(), { initialValue: [] as CatalogOption[] });
  readonly statuses = toSignal(this.catalogService.getStatuses(), { initialValue: [] as CatalogOption[] });

  readonly loading = signal(true);
  readonly result = signal<Page<ItemSummary> | null>(null);

  readonly filters = signal<Filters>({
    keyword: '', city: '', province: '', category: '', status: '', sort: 'createdAt,desc', page: 0
  });

  // Modelos de los campos del buscador (hero)
  heroKeyword = '';
  heroCity = '';

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => this.applyParams(params));
  }

  private applyParams(params: Params): void {
    const f: Filters = {
      keyword: params['keyword'] ?? '',
      city: params['city'] ?? '',
      province: params['province'] ?? '',
      category: params['category'] ?? '',
      status: params['status'] ?? '',
      sort: params['sort'] ?? 'createdAt,desc',
      page: params['page'] ? Number(params['page']) : 0
    };
    this.filters.set(f);
    this.heroKeyword = f.keyword;
    this.heroCity = f.city;
    this.load(f);
  }

  private load(f: Filters): void {
    this.loading.set(true);
    this.itemService.search({
      keyword: f.keyword || null,
      city: f.city || null,
      province: f.province || null,
      category: f.category || null,
      status: f.status || null,
      sort: f.sort,
      page: f.page,
      size: 12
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
    const merged = { ...this.filters(), ...patch };
    if (!('page' in patch)) merged.page = 0;

    const queryParams: Params = {};
    if (merged.keyword) queryParams['keyword'] = merged.keyword;
    if (merged.city) queryParams['city'] = merged.city;
    if (merged.province) queryParams['province'] = merged.province;
    if (merged.category) queryParams['category'] = merged.category;
    if (merged.status) queryParams['status'] = merged.status;
    if (merged.sort && merged.sort !== 'createdAt,desc') queryParams['sort'] = merged.sort;
    if (merged.page) queryParams['page'] = merged.page;

    this.router.navigate(['/'], { queryParams });
  }

  submitHero(): void {
    this.navigate({ keyword: this.heroKeyword.trim(), city: this.heroCity.trim() });
  }

  onHeroCitySelected(city: CitySuggestion): void {
    this.heroCity = city.name;
    this.submitHero();
  }

  selectCategory(category: string): void {
    this.navigate({ category: this.filters().category === category ? '' : category });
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

  clearFilters(): void {
    this.heroKeyword = '';
    this.heroCity = '';
    this.router.navigate(['/'], { queryParams: {} });
  }

  hasActiveFilters(): boolean {
    const f = this.filters();
    return !!(f.keyword || f.city || f.province || f.category || f.status);
  }
}
