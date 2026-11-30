import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Page } from '../models/common.model';
import {
  ItemDetail,
  ItemFormData,
  ItemSearchParams,
  ItemStatus,
  ItemSummary
} from '../models/item.model';

@Injectable({ providedIn: 'root' })
export class ItemService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/items`;

  search(params: ItemSearchParams): Observable<Page<ItemSummary>> {
    let httpParams = new HttpParams();
    if (params.keyword) httpParams = httpParams.set('keyword', params.keyword);
    if (params.category) httpParams = httpParams.set('category', params.category);
    if (params.city) httpParams = httpParams.set('city', params.city);
    if (params.province) httpParams = httpParams.set('province', params.province);
    if (params.status) httpParams = httpParams.set('status', params.status);
    httpParams = httpParams.set('page', (params.page ?? 0).toString());
    httpParams = httpParams.set('size', (params.size ?? 12).toString());
    if (params.sort) httpParams = httpParams.set('sort', params.sort);
    return this.http.get<Page<ItemSummary>>(this.base, { params: httpParams });
  }

  getById(id: number): Observable<ItemDetail> {
    return this.http.get<ItemDetail>(`${this.base}/${id}`);
  }

  related(id: number): Observable<ItemSummary[]> {
    return this.http.get<ItemSummary[]>(`${this.base}/${id}/related`);
  }

  create(data: ItemFormData, images: File[]): Observable<ItemDetail> {
    const form = new FormData();
    form.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }));
    images.forEach((file) => form.append('images', file));
    return this.http.post<ItemDetail>(this.base, form);
  }

  update(id: number, data: ItemFormData): Observable<ItemDetail> {
    return this.http.put<ItemDetail>(`${this.base}/${id}`, data);
  }

  updateStatus(id: number, status: ItemStatus): Observable<ItemDetail> {
    return this.http.patch<ItemDetail>(`${this.base}/${id}/status`, { status });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  addImages(id: number, images: File[]): Observable<ItemDetail> {
    const form = new FormData();
    images.forEach((file) => form.append('images', file));
    return this.http.post<ItemDetail>(`${this.base}/${id}/images`, form);
  }

  deleteImage(id: number, imageId: number): Observable<ItemDetail> {
    return this.http.delete<ItemDetail>(`${this.base}/${id}/images/${imageId}`);
  }

  myItems(status: string | null, page: number, size = 12): Observable<Page<ItemSummary>> {
    let params = new HttpParams().set('page', page.toString()).set('size', size.toString());
    if (status) params = params.set('status', status);
    return this.http.get<Page<ItemSummary>>(`${environment.apiUrl}/users/me/items`, { params });
  }

  userItems(userId: number, page: number, size = 12): Observable<Page<ItemSummary>> {
    const params = new HttpParams().set('page', page.toString()).set('size', size.toString());
    return this.http.get<Page<ItemSummary>>(
      `${environment.apiUrl}/users/${userId}/items`, { params });
  }
}
