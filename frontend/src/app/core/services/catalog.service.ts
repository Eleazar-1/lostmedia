import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CatalogOption } from '../models/common.model';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/catalog`;

  private categories$?: Observable<CatalogOption[]>;
  private statuses$?: Observable<CatalogOption[]>;

  getCategories(): Observable<CatalogOption[]> {
    if (!this.categories$) {
      this.categories$ = this.http
        .get<CatalogOption[]>(`${this.base}/categories`)
        .pipe(shareReplay(1));
    }
    return this.categories$;
  }

  getStatuses(): Observable<CatalogOption[]> {
    if (!this.statuses$) {
      this.statuses$ = this.http
        .get<CatalogOption[]>(`${this.base}/statuses`)
        .pipe(shareReplay(1));
    }
    return this.statuses$;
  }
}
