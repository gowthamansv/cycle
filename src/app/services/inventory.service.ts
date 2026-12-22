import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AppConfigService } from '../app.config.service';
import {
  InventoryDetailDto,
  InventoryQueryParams,
  PagedInventoryResponse,
  UpdateInventoryThresholdResponse,
} from '../models/api.models';
import { SessionCacheService } from './session-cache.service';

@Injectable({
  providedIn: 'root',
})
export class InventoryService {
  private http = inject(HttpClient);
  private configService = inject(AppConfigService);
  private sessionCache = inject(SessionCacheService);

  private get apiUrl(): string {
    return this.configService.apiUrl;
  }

  getInventoryPaged(query: InventoryQueryParams = {}): Observable<PagedInventoryResponse> {
    let params = new HttpParams()
      .set('page', String(query.page ?? 1))
      .set('pageSize', String(query.pageSize ?? 20))
      .set('stockStatus', query.stockStatus ?? 'all')
      .set('valuationStatus', query.valuationStatus ?? 'all');

    if (query.serviceCenterId) params = params.set('serviceCenterId', query.serviceCenterId);
    if (query.search && query.search.trim().length > 0) {
      params = params.set('search', query.search.trim());
    }

    return this.sessionCache.getOrFetch(
      'inventory:list',
      params.toString(),
      () => this.http.get<PagedInventoryResponse>(`${this.apiUrl}api/inventory`, { params }),
      { maxEntries: 25 }
    );
  }

  getInventoryDetail(id: string): Observable<InventoryDetailDto> {
    return this.sessionCache.getOrFetch('inventory:detail', id, () =>
      this.http.get<InventoryDetailDto>(`${this.apiUrl}api/inventory/${id}`)
    );
  }

  updateThreshold(id: string, reorderThreshold: number): Observable<UpdateInventoryThresholdResponse> {
    return this.http
      .put<UpdateInventoryThresholdResponse>(`${this.apiUrl}api/inventory/${id}/threshold`, { reorderThreshold })
      .pipe(
        tap(() => {
          this.sessionCache.invalidatePrefix('inventory:list');
          this.sessionCache.invalidatePrefix(`inventory:detail::${id}`);
        })
      );
  }
}
