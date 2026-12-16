import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AppConfigService } from '../app.config.service';
import { SessionCacheService } from './session-cache.service';
import {
  Cycle,
  PagedCyclesResponse,
  CycleQueryParams,
  CreateCycleRequest,
  CreateCycleResponse,
  CycleServiceInfoResponse,
  UpdateCycleRequest,
  UpdateCycleResponse
} from '../models/api.models';

@Injectable({
  providedIn: 'root'
})
export class CycleService {
  private http = inject(HttpClient);
  private configService = inject(AppConfigService);
  private sessionCache = inject(SessionCacheService);

  cycles = signal<Cycle[]>([]);
  isLoading = signal<boolean>(false);

  private get baseUrl(): string {
    return this.configService.apiUrl;
  }

  /**
   * Legacy GET /api/cycles
   */
  getCycles(): Observable<Cycle[]> {
    this.isLoading.set(true);
    return this.http.get<Cycle[]>(`${this.baseUrl}api/cycles`).pipe(
      tap({
        next: (data) => {
          this.cycles.set(data ?? []);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
        }
      })
    );
  }

  /**
   * Paged GET /api/cycles?paged=true&page=1&pageSize=20
   */
  getCyclesPaged(query: CycleQueryParams = {}): Observable<PagedCyclesResponse> {
    this.isLoading.set(true);
    const page = query.page && query.page >= 1 ? query.page : 1;
    const pageSize = query.pageSize && query.pageSize >= 1 ? Math.min(query.pageSize, 100) : 20;

    let params = new HttpParams()
      .set('paged', 'true')
      .set('page', String(page))
      .set('pageSize', String(pageSize));

    if (query.search?.trim()) params = params.set('search', query.search.trim());
    if (query.isActive === true || query.isActive === false) {
      params = params.set('isActive', String(query.isActive));
    }
    if (query.customerId) params = params.set('customerId', query.customerId);

    return this.http.get<PagedCyclesResponse>(`${this.baseUrl}api/cycles`, { params }).pipe(
      tap({
        next: (res) => {
          this.cycles.set(res?.items ?? []);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
        }
      })
    );
  }

  /**
   * POST /api/cycles
   */
  createCycle(req: CreateCycleRequest): Observable<CreateCycleResponse> {
    return this.http.post<CreateCycleResponse>(`${this.baseUrl}api/cycles`, req).pipe(
      tap(() => {
        this.sessionCache.invalidatePrefix('misc:customerCycles');
        this.sessionCache.markDirty('dashboard:summary');
      })
    );
  }

  /**
   * GET /api/cycles/{cycleId}/service-info
   */
  getCycleServiceInfo(cycleId: string): Observable<CycleServiceInfoResponse> {
    return this.http.get<CycleServiceInfoResponse>(`${this.baseUrl}api/cycles/${cycleId}/service-info`);
  }

  /**
   * GET /api/cycles/{id}
   */
  getCycleById(id: string): Observable<Cycle> {
    return this.http.get<Cycle>(`${this.baseUrl}api/cycles/${id}`);
  }

  /**
   * PUT /api/cycles/{id}
   */
  updateCycle(id: string, req: UpdateCycleRequest): Observable<UpdateCycleResponse> {
    return this.http.put<UpdateCycleResponse>(`${this.baseUrl}api/cycles/${id}`, req).pipe(
      tap(() => {
        this.sessionCache.invalidatePrefix('misc:customerCycles');
        this.sessionCache.markDirty('dashboard:summary');
      })
    );
  }

  /**
   * DELETE /api/cycles/{id} (Admin only, soft-deactivation)
   */
  deleteCycle(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}api/cycles/${id}`).pipe(
      tap(() => {
        this.sessionCache.invalidatePrefix('misc:customerCycles');
        this.sessionCache.markDirty('dashboard:summary');
      })
    );
  }
}
