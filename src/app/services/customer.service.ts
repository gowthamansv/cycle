import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AppConfigService } from '../app.config.service';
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

  readonly isGetAvailable = true;

  private get baseUrl(): string {
    return this.configService.apiUrl;
  }

  getCustomers(options?: {
    page?: number;
    pageSize?: number;
    search?: string;
    sortBy?: string;
    sortDirection?: 'asc' | 'desc';
  }): Observable<PagedResult<CustomerResponse>> {
    let params = new HttpParams();
    if (options?.page) params = params.set('page', String(options.page));
    if (options?.pageSize) params = params.set('pageSize', String(options.pageSize));
    if (options?.search) params = params.set('search', options.search);
    if (options?.sortBy) params = params.set('sortBy', options.sortBy);
    if (options?.sortDirection) params = params.set('sortDirection', options.sortDirection);

    return this.http.get<PagedResult<CustomerResponse>>(`${this.baseUrl}api/customers`, { params });
  }

  getCustomerById(id: string): Observable<CustomerResponse> {
    return this.http.get<CustomerResponse>(`${this.baseUrl}api/customers/${id}`);
  }

  createCustomer(req: CreateCustomerRequest): Observable<CreateCustomerResponse> {
    return this.http.post<CreateCustomerResponse>(`${this.baseUrl}api/customers`, req);
  }

  updateCustomer(id: string, req: UpdateCustomerRequest): Observable<CustomerResponse> {
    return this.http.put<CustomerResponse>(`${this.baseUrl}api/customers/${id}`, req);
  }

  deleteCustomer(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}api/customers/${id}`);
  }
}
