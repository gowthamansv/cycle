import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AppConfigService } from '../app.config.service';
import { PagedServiceHistoryResponse } from '../models/api.models';

@Injectable({
  providedIn: 'root',
})
export class ServiceHistoryService {
  private http = inject(HttpClient);
  private configService = inject(AppConfigService);

  private get baseUrl(): string {
    return this.configService.apiUrl;
  }

  getServiceHistory(options?: {
    page?: number;
    pageSize?: number;
    cycleId?: string;
    customerId?: string;
    technicianId?: string;
    fromDate?: string;
    toDate?: string;
    search?: string;
    sortBy?: 'serviceDate' | 'finalAmount' | 'createdAt';
    sortDirection?: 'asc' | 'desc';
  }): Observable<PagedServiceHistoryResponse> {
    let params = new HttpParams();
    if (options?.page) params = params.set('page', String(options.page));
    if (options?.pageSize) params = params.set('pageSize', String(options.pageSize));
    if (options?.cycleId) params = params.set('cycleId', options.cycleId);
    if (options?.customerId) params = params.set('customerId', options.customerId);
    if (options?.technicianId) params = params.set('technicianId', options.technicianId);
    if (options?.fromDate) params = params.set('fromDate', options.fromDate);
    if (options?.toDate) params = params.set('toDate', options.toDate);
    if (options?.search) params = params.set('search', options.search);
    if (options?.sortBy) params = params.set('sortBy', options.sortBy);
    if (options?.sortDirection) params = params.set('sortDirection', options.sortDirection);

    return this.http.get<PagedServiceHistoryResponse>(`${this.baseUrl}api/service-history`, { params });
  }

  getCycleServiceHistory(cycleId: string, page = 1, pageSize = 20): Observable<PagedServiceHistoryResponse> {
    const params = new HttpParams().set('page', String(page)).set('pageSize', String(pageSize));
    return this.http.get<PagedServiceHistoryResponse>(`${this.baseUrl}api/cycles/${cycleId}/service-history`, { params });
  }

  getCustomerServiceHistory(customerId: string, page = 1, pageSize = 20): Observable<PagedServiceHistoryResponse> {
    const params = new HttpParams().set('page', String(page)).set('pageSize', String(pageSize));
    return this.http.get<PagedServiceHistoryResponse>(`${this.baseUrl}api/customers/${customerId}/service-history`, { params });
  }
}
