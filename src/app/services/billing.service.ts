import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AppConfigService } from '../app.config.service';
import {
  CreateInvoiceRequest,
  InvoiceCreateResponse,
  InvoiceDetailDto,
  InvoiceQueryParams,
  InvoiceTaxMode,
  IssueInvoiceResponse,
  PagedInvoicesResponse,
  PayInvoiceRequest,
  PayInvoiceResponse,
  RecordTicketAdvanceRequest,
  TicketAdvanceDto,
  UpdateInvoiceRequest,
} from '../models/api.models';
import { SessionCacheService } from './session-cache.service';

export interface BillingLinePreview {
  taxableValue: number;
  taxAmount: number;
  totalAmount: number;
}

export function calculateBillingLinePreview(
  quantity: number,
  unitPrice: number,
  discountAmount: number,
  taxMode: InvoiceTaxMode,
  gstRate: number
): BillingLinePreview {
  const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
  if (!quantity || quantity <= 0 || unitPrice < 0 || discountAmount < 0 || gstRate < 0) {
    return { taxableValue: 0, taxAmount: 0, totalAmount: 0 };
  }
  const grossEntered = round2(unitPrice * quantity);
  const clampedDiscount = Math.min(discountAmount, grossEntered);

  if (taxMode === 'Inclusive') {
    const netGross = round2(grossEntered - clampedDiscount);
    const taxableValue = gstRate === 0 ? netGross : round2(netGross / (1 + gstRate / 100));
    const taxAmount = round2(netGross - taxableValue);
    return { taxableValue, taxAmount, totalAmount: round2(taxableValue + taxAmount) };
  }

  const taxableValue = round2(grossEntered - clampedDiscount);
  const taxAmount = gstRate === 0 ? 0 : round2((taxableValue * gstRate) / 100);
  return { taxableValue, taxAmount, totalAmount: round2(taxableValue + taxAmount) };
}

@Injectable({
  providedIn: 'root',
})
export class BillingService {
  private http = inject(HttpClient);
  private configService = inject(AppConfigService);
  private sessionCache = inject(SessionCacheService);

  private get apiUrl(): string {
    return this.configService.apiUrl;
  }

  getInvoicesPaged(query: InvoiceQueryParams = {}): Observable<PagedInvoicesResponse> {
    let params = new HttpParams()
      .set('page', String(query.page ?? 1))
      .set('pageSize', String(query.pageSize ?? 20));

    if (query.serviceCenterId) params = params.set('serviceCenterId', query.serviceCenterId);
    if (query.ticketId) params = params.set('ticketId', query.ticketId);
    if (query.customerId) params = params.set('customerId', query.customerId);
    if (query.status) params = params.set('status', query.status);
    if (query.fromDate) params = params.set('fromDate', query.fromDate);
    if (query.toDate) params = params.set('toDate', query.toDate);
    if (query.search && query.search.trim().length > 0) {
      params = params.set('search', query.search.trim());
    }

    return this.sessionCache.getOrFetch(
      'invoices:list',
      params.toString(),
      () => this.http.get<PagedInvoicesResponse>(`${this.apiUrl}api/invoices`, { params }),
      { maxEntries: 25 }
    );
  }

  getInvoiceById(id: string): Observable<InvoiceDetailDto> {
    return this.sessionCache.getOrFetch('invoices:detail', id, () =>
      this.http.get<InvoiceDetailDto>(`${this.apiUrl}api/invoices/${id}`)
    );
  }

  createInvoice(payload: CreateInvoiceRequest): Observable<InvoiceCreateResponse> {
    return this.http.post<InvoiceCreateResponse>(`${this.apiUrl}api/invoices`, payload).pipe(
      tap(() => this.invalidateAfterMutation())
    );
  }

  updateInvoice(id: string, payload: UpdateInvoiceRequest): Observable<InvoiceCreateResponse> {
    return this.http.put<InvoiceCreateResponse>(`${this.apiUrl}api/invoices/${id}`, payload).pipe(
      tap(() => this.invalidateAfterMutation(id))
    );
  }

  issueInvoice(id: string, idempotencyKey?: string): Observable<IssueInvoiceResponse> {
    return this.http.post<IssueInvoiceResponse>(`${this.apiUrl}api/invoices/${id}/issue`, { idempotencyKey }).pipe(
      tap(() => {
        this.invalidateAfterMutation(id);
        this.sessionCache.invalidatePrefix('inventory:list');
        this.sessionCache.invalidatePrefix('inventory:detail');
        this.sessionCache.invalidatePrefix('advances:ticket');
        this.sessionCache.invalidatePrefix('accounts:');
      })
    );
  }

  payInvoice(id: string, payload: PayInvoiceRequest): Observable<PayInvoiceResponse> {
    return this.http.post<PayInvoiceResponse>(`${this.apiUrl}api/invoices/${id}/payments`, payload).pipe(
      tap(() => {
        this.invalidateAfterMutation(id);
        this.sessionCache.invalidatePrefix('accounts:');
      })
    );
  }

  getTicketAdvances(ticketId: string): Observable<TicketAdvanceDto[]> {
    return this.sessionCache.getOrFetch('advances:ticket', ticketId, () =>
      this.http.get<TicketAdvanceDto[]>(`${this.apiUrl}api/tickets/${ticketId}/advances`)
    );
  }

  recordTicketAdvance(ticketId: string, payload: RecordTicketAdvanceRequest): Observable<TicketAdvanceDto> {
    return this.http.post<TicketAdvanceDto>(`${this.apiUrl}api/tickets/${ticketId}/advances`, payload).pipe(
      tap(() => {
        this.sessionCache.invalidatePrefix(`advances:ticket::${ticketId}`);
        this.sessionCache.invalidatePrefix('accounts:');
      })
    );
  }

  downloadInvoicePdf(id: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}api/invoices/${id}/pdf`, { responseType: 'blob' });
  }

  downloadThermalReceipt(id: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}api/invoices/${id}/receipt`, { responseType: 'blob' });
  }

  private invalidateAfterMutation(id?: string): void {
    this.sessionCache.invalidatePrefix('invoices:list');
    if (id) {
      this.sessionCache.invalidatePrefix(`invoices:detail::${id}`);
    } else {
      this.sessionCache.invalidatePrefix('invoices:detail');
    }
  }
}
