import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AppConfigService } from '../app.config.service';
import {
  CreateIncomingBatchRequest,
  CreateIncomingBatchResponse,
  CreatePurchaseRequest,
  PagedPurchasesResponse,
  PostIncomingBatchRequest,
  PostIncomingBatchResponse,
  PostPurchaseRequest,
  PostPurchaseResponse,
  PurchaseDetailDto,
  PurchaseQueryParams,
  PurchaseTaxMode,
} from '../models/api.models';
import { SessionCacheService } from './session-cache.service';

export interface PurchaseLinePreview {
  baseAmount: number;
  taxAmount: number;
  grossAmount: number;
}

export function calculatePurchaseLinePreview(
  quantity: number,
  enteredUnitCost: number,
  taxMode: PurchaseTaxMode,
  gstRate: number
): PurchaseLinePreview {
  const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
  if (!quantity || quantity <= 0 || enteredUnitCost < 0 || gstRate < 0) {
    return { baseAmount: 0, taxAmount: 0, grossAmount: 0 };
  }

  if (taxMode === 'Inclusive') {
    const grossAmount = round2(enteredUnitCost * quantity);
    const baseAmount = gstRate === 0 ? grossAmount : round2(grossAmount / (1 + gstRate / 100));
    const taxAmount = round2(grossAmount - baseAmount);
    return { baseAmount, taxAmount, grossAmount };
  }

  const baseAmount = round2(enteredUnitCost * quantity);
  const grossAmount = gstRate === 0 ? baseAmount : round2(baseAmount * (1 + gstRate / 100));
  const taxAmount = round2(grossAmount - baseAmount);
  return { baseAmount, taxAmount, grossAmount };
}

@Injectable({
  providedIn: 'root',
})
export class PurchaseService {
  private http = inject(HttpClient);
  private configService = inject(AppConfigService);
  private sessionCache = inject(SessionCacheService);

  private get apiUrl(): string {
    return this.configService.apiUrl;
  }

  getPurchasesPaged(query: PurchaseQueryParams = {}): Observable<PagedPurchasesResponse> {
    let params = new HttpParams()
      .set('page', String(query.page ?? 1))
      .set('pageSize', String(query.pageSize ?? 20));

    if (query.serviceCenterId) params = params.set('serviceCenterId', query.serviceCenterId);
    if (query.supplierId) params = params.set('supplierId', query.supplierId);
    if (query.status) params = params.set('status', query.status);
    if (query.fromDate) params = params.set('fromDate', query.fromDate);
    if (query.toDate) params = params.set('toDate', query.toDate);
    if (query.search && query.search.trim().length > 0) {
      params = params.set('search', query.search.trim());
    }

    return this.sessionCache.getOrFetch(
      'purchases:list',
      params.toString(),
      () => this.http.get<PagedPurchasesResponse>(`${this.apiUrl}api/purchases`, { params }),
      { maxEntries: 25 }
    );
  }

  getPurchaseById(id: string): Observable<PurchaseDetailDto> {
    return this.sessionCache.getOrFetch('purchases:detail', id, () =>
      this.http.get<PurchaseDetailDto>(`${this.apiUrl}api/purchases/${id}`)
    );
  }

  createPurchase(payload: CreatePurchaseRequest): Observable<PurchaseDetailDto> {
    return this.http.post<PurchaseDetailDto>(`${this.apiUrl}api/purchases`, payload).pipe(
      tap(() => this.invalidateAfterMutation())
    );
  }

  postPurchase(id: string, payload: PostPurchaseRequest): Observable<PostPurchaseResponse> {
    return this.http.post<PostPurchaseResponse>(`${this.apiUrl}api/purchases/${id}/post`, payload).pipe(
      tap(() => {
        this.invalidateAfterMutation(id);
        this.sessionCache.invalidatePrefix('inventory:list');
        this.sessionCache.invalidatePrefix('inventory:detail');
        this.sessionCache.invalidatePrefix('accounts:');
      })
    );
  }

  createIncomingBatch(payload: CreateIncomingBatchRequest): Observable<CreateIncomingBatchResponse> {
    return this.http.post<CreateIncomingBatchResponse>(`${this.apiUrl}api/purchases/batch`, payload).pipe(
      tap(() => this.invalidateAfterMutation())
    );
  }

  postIncomingBatch(payload: PostIncomingBatchRequest): Observable<PostIncomingBatchResponse> {
    return this.http.post<PostIncomingBatchResponse>(`${this.apiUrl}api/purchases/batch/post`, payload).pipe(
      tap(() => {
        this.invalidateAfterMutation();
        this.sessionCache.invalidatePrefix('inventory:list');
        this.sessionCache.invalidatePrefix('inventory:detail');
        this.sessionCache.invalidatePrefix('accounts:');
      })
    );
  }

  private invalidateAfterMutation(id?: string): void {
    this.sessionCache.invalidatePrefix('purchases:list');
    this.sessionCache.invalidatePrefix('parts:list');
    this.sessionCache.invalidatePrefix('misc:parts');
    if (id) {
      this.sessionCache.invalidatePrefix(`purchases:detail::${id}`);
    } else {
      this.sessionCache.invalidatePrefix('purchases:detail');
    }
  }
}
