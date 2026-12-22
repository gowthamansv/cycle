import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AppConfigService } from '../app.config.service';
import {
  CreateSupplierRequest,
  PagedSuppliersResponse,
  SupplierDto,
  SupplierQueryParams,
  UpdateSupplierRequest,
} from '../models/api.models';
import { SessionCacheService } from './session-cache.service';

@Injectable({
  providedIn: 'root',
})
export class SupplierService {
  private http = inject(HttpClient);
  private configService = inject(AppConfigService);
  private sessionCache = inject(SessionCacheService);

  private get apiUrl(): string {
    return this.configService.apiUrl;
  }

  getSuppliersPaged(query: SupplierQueryParams = {}): Observable<PagedSuppliersResponse> {
    let params = new HttpParams()
      .set('page', String(query.page ?? 1))
      .set('pageSize', String(query.pageSize ?? 20))
      .set('sortBy', query.sortBy ?? 'name')
      .set('sortDirection', query.sortDirection ?? 'asc');

    if (query.search && query.search.trim().length > 0) {
      params = params.set('search', query.search.trim());
    }
    if (query.isActive !== undefined && query.isActive !== null) {
      params = params.set('isActive', String(query.isActive));
    }

    return this.sessionCache.getOrFetch(
      'suppliers:list',
      params.toString(),
      () => this.http.get<PagedSuppliersResponse>(`${this.apiUrl}api/suppliers`, { params }),
      { maxEntries: 25 }
    );
  }

  getSupplierById(id: string): Observable<SupplierDto> {
    return this.sessionCache.getOrFetch('suppliers:detail', id, () =>
      this.http.get<SupplierDto>(`${this.apiUrl}api/suppliers/${id}`)
    );
  }

  createSupplier(payload: CreateSupplierRequest): Observable<SupplierDto> {
    return this.http.post<SupplierDto>(`${this.apiUrl}api/suppliers`, payload).pipe(
      tap(() => this.invalidateAfterMutation())
    );
  }

  updateSupplier(id: string, payload: UpdateSupplierRequest): Observable<SupplierDto> {
    return this.http.put<SupplierDto>(`${this.apiUrl}api/suppliers/${id}`, payload).pipe(
      tap(() => this.invalidateAfterMutation(id))
    );
  }

  deactivateSupplier(id: string): Observable<{ id: string; isActive: boolean }> {
    return this.http.delete<{ id: string; isActive: boolean }>(`${this.apiUrl}api/suppliers/${id}`).pipe(
      tap(() => this.invalidateAfterMutation(id))
    );
  }

  private invalidateAfterMutation(id?: string): void {
    this.sessionCache.invalidatePrefix('suppliers:list');
    if (id) {
      this.sessionCache.invalidatePrefix(`suppliers:detail::${id}`);
    } else {
      this.sessionCache.invalidatePrefix('suppliers:detail');
    }
  }
}
