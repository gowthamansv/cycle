import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AppConfigService } from '../app.config.service';
import { SessionCacheService } from './session-cache.service';
import {
  CreateCustomerRequest,
  CreateCustomerResponse,
  CustomerResponse,
  PagedResult,
  UpdateCustomerRequest,
} from '../models/api.models';

@Injectable({
  providedIn: 'root',
})
export class CustomerService {
  private http = inject(HttpClient);
  private configService = inject(AppConfigService);
  private sessionCache = inject(SessionCacheService);

  readonly isGetAvailable = true;

  private get baseUrl(): string {
    return this.configService.apiUrl;
  }

  getCustomers(options?: {
    page?: number;
    pageSize?: number;
    search?: string;
    isActive?: boolean | null;
    sortBy?: string;
    sortDirection?: 'asc' | 'desc';
  }): Observable<PagedResult<CustomerResponse>> {
    let params = new HttpParams();
    if (options?.page) params = params.set('page', String(options.page));
    if (options?.pageSize) params = params.set('pageSize', String(options.pageSize));
    if (options?.search?.trim()) params = params.set('search', options.search.trim());
    if (options?.isActive === true || options?.isActive === false) {
      params = params.set('isActive', String(options.isActive));
    }
    if (options?.sortBy) params = params.set('sortBy', options.sortBy);
    if (options?.sortDirection) params = params.set('sortDirection', options.sortDirection);

    return this.http.get<PagedResult<CustomerResponse>>(`${this.baseUrl}api/customers`, { params });
  }

  getCustomerById(id: string): Observable<CustomerResponse> {
    return this.http.get<CustomerResponse>(`${this.baseUrl}api/customers/${id}`);
  }

  createCustomer(req: CreateCustomerRequest): Observable<CreateCustomerResponse> {
    return this.http.post<CreateCustomerResponse>(`${this.baseUrl}api/customers`, req).pipe(
      tap(() => {
        this.sessionCache.invalidatePrefix('misc:customersSearch');
        this.sessionCache.markDirty('dashboard:summary');
      })
    );
  }

  updateCustomer(id: string, req: UpdateCustomerRequest): Observable<CustomerResponse> {
    return this.http.put<CustomerResponse>(`${this.baseUrl}api/customers/${id}`, req).pipe(
      tap(() => {
        this.sessionCache.invalidatePrefix('misc:customersSearch');
        this.sessionCache.invalidatePrefix(`misc:customerCycles::${id}`);
        this.sessionCache.markDirty('dashboard:summary');
      })
    );
  }

  deleteCustomer(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}api/customers/${id}`).pipe(
      tap(() => {
        this.sessionCache.invalidatePrefix('misc:customersSearch');
        this.sessionCache.invalidatePrefix(`misc:customerCycles::${id}`);
        this.sessionCache.markDirty('dashboard:summary');
      })
    );
  }
}
