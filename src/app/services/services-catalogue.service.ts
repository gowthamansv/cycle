import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AppConfigService } from '../app.config.service';
import {
  AdminServiceDto,
  CreateServiceRequest,
  PagedServicesResponse,
  ServiceQueryParams,
  UpdateServiceRequest,
} from '../models/api.models';
import { SessionCacheService } from './session-cache.service';
import { MiscService } from './misc.service';

@Injectable({
  providedIn: 'root',
})
export class ServicesCatalogueService {
  private http = inject(HttpClient);
  private configService = inject(AppConfigService);
  private sessionCache = inject(SessionCacheService);
  private miscService = inject(MiscService);

  private get apiUrl(): string {
    return this.configService.apiUrl;
  }

  getServicesPaged(query: ServiceQueryParams = {}): Observable<PagedServicesResponse> {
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

    const cacheKey = params.toString();
    return this.sessionCache.getOrFetch(
      'services:list',
      cacheKey,
      () => this.http.get<PagedServicesResponse>(`${this.apiUrl}api/services`, { params }),
      { maxEntries: 25 }
    );
  }

  getServiceById(id: string): Observable<AdminServiceDto> {
    return this.sessionCache.getOrFetch('services:detail', id, () =>
      this.http.get<AdminServiceDto>(`${this.apiUrl}api/services/${id}`)
    );
  }

  createService(payload: CreateServiceRequest): Observable<AdminServiceDto> {
    return this.http.post<AdminServiceDto>(`${this.apiUrl}api/services`, payload).pipe(
      tap(() => this.invalidateAfterMutation())
    );
  }

  updateService(id: string, payload: UpdateServiceRequest): Observable<AdminServiceDto> {
    return this.http.put<AdminServiceDto>(`${this.apiUrl}api/services/${id}`, payload).pipe(
      tap(() => this.invalidateAfterMutation(id))
    );
  }

  deleteService(id: string): Observable<{ id: string; isActive: boolean }> {
    return this.http.delete<{ id: string; isActive: boolean }>(`${this.apiUrl}api/services/${id}`).pipe(
      tap(() => this.invalidateAfterMutation(id))
    );
  }

  private invalidateAfterMutation(id?: string): void {
    this.sessionCache.invalidatePrefix('services:list');
    if (id) {
      this.sessionCache.invalidatePrefix(`services:detail::${id}`);
    } else {
      this.sessionCache.invalidatePrefix('services:detail');
    }
    this.miscService.invalidateServices();
  }
}
