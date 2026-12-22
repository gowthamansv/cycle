import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AppConfigService } from '../app.config.service';
import {
  AdminPartDto,
  CreatePartRequest,
  PagedPartsResponse,
  PartQueryParams,
  UpdatePartRequest,
} from '../models/api.models';
import { SessionCacheService } from './session-cache.service';
import { MiscService } from './misc.service';

@Injectable({
  providedIn: 'root',
})
export class PartsService {
  private http = inject(HttpClient);
  private configService = inject(AppConfigService);
  private sessionCache = inject(SessionCacheService);
  private miscService = inject(MiscService);

  private get apiUrl(): string {
    return this.configService.apiUrl;
  }

  getPartsPaged(query: PartQueryParams = {}): Observable<PagedPartsResponse> {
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
      'parts:list',
      cacheKey,
      () => this.http.get<PagedPartsResponse>(`${this.apiUrl}api/parts`, { params }),
      { maxEntries: 25 }
    );
  }

  getPartById(id: string): Observable<AdminPartDto> {
    return this.sessionCache.getOrFetch('parts:detail', id, () =>
      this.http.get<AdminPartDto>(`${this.apiUrl}api/parts/${id}`)
    );
  }

  createPart(payload: CreatePartRequest): Observable<AdminPartDto> {
    return this.http.post<AdminPartDto>(`${this.apiUrl}api/parts`, payload).pipe(
      tap(() => this.invalidateAfterMutation())
    );
  }

  updatePart(id: string, payload: UpdatePartRequest): Observable<AdminPartDto> {
    return this.http.put<AdminPartDto>(`${this.apiUrl}api/parts/${id}`, payload).pipe(
      tap(() => this.invalidateAfterMutation(id))
    );
  }

  deletePart(id: string): Observable<{ id: string; isActive: boolean }> {
    return this.http.delete<{ id: string; isActive: boolean }>(`${this.apiUrl}api/parts/${id}`).pipe(
      tap(() => this.invalidateAfterMutation(id))
    );
  }

  private invalidateAfterMutation(id?: string): void {
    this.sessionCache.invalidatePrefix('parts:list');
    if (id) {
      this.sessionCache.invalidatePrefix(`parts:detail::${id}`);
    } else {
      this.sessionCache.invalidatePrefix('parts:detail');
    }
    this.miscService.invalidateParts();
  }
}
