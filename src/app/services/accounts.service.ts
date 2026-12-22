import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AppConfigService } from '../app.config.service';
import {
  AccountsDashboardDto,
  AccountsFilterParams,
  BalanceSheetDto,
  CashFlowDto,
  CreateExpenseRequest,
  ExpenseCategoryDto,
  ExpenseItemDto,
  ProfitLossDto,
  TrialBalanceDto,
} from '../models/api.models';
import { SessionCacheService } from './session-cache.service';

@Injectable({
  providedIn: 'root',
})
export class AccountsService {
  private http = inject(HttpClient);
  private configService = inject(AppConfigService);
  private sessionCache = inject(SessionCacheService);

  private get apiUrl(): string {
    return this.configService.apiUrl;
  }

  private buildParams(filter: AccountsFilterParams): HttpParams {
    let params = new HttpParams();
    if (filter.period) params = params.set('period', filter.period);
    if (filter.fromDate) params = params.set('fromDate', filter.fromDate);
    if (filter.toDate) params = params.set('toDate', filter.toDate);
    if (filter.serviceCenterId) params = params.set('serviceCenterId', filter.serviceCenterId);
    if (filter.page) params = params.set('page', String(filter.page));
    if (filter.pageSize) params = params.set('pageSize', String(filter.pageSize));
    return params;
  }

  getDashboard(filter: AccountsFilterParams = {}): Observable<AccountsDashboardDto> {
    const params = this.buildParams(filter);
    return this.sessionCache.getOrFetch(
      'accounts:dashboard',
      params.toString(),
      () => this.http.get<AccountsDashboardDto>(`${this.apiUrl}api/accounts/dashboard`, { params })
    );
  }

  getTrialBalance(filter: AccountsFilterParams = {}): Observable<TrialBalanceDto> {
    const params = this.buildParams(filter);
    return this.sessionCache.getOrFetch(
      'accounts:trial-balance',
      params.toString(),
      () => this.http.get<TrialBalanceDto>(`${this.apiUrl}api/accounts/trial-balance`, { params })
    );
  }

  getProfitLoss(filter: AccountsFilterParams = {}): Observable<ProfitLossDto> {
    const params = this.buildParams(filter);
    return this.sessionCache.getOrFetch(
      'accounts:profit-loss',
      params.toString(),
      () => this.http.get<ProfitLossDto>(`${this.apiUrl}api/accounts/profit-loss`, { params })
    );
  }

  getBalanceSheet(filter: AccountsFilterParams = {}): Observable<BalanceSheetDto> {
    const params = this.buildParams(filter);
    return this.sessionCache.getOrFetch(
      'accounts:balance-sheet',
      params.toString(),
      () => this.http.get<BalanceSheetDto>(`${this.apiUrl}api/accounts/balance-sheet`, { params })
    );
  }

  getCashFlow(filter: AccountsFilterParams = {}): Observable<CashFlowDto> {
    const params = this.buildParams(filter);
    return this.sessionCache.getOrFetch(
      'accounts:cash-flow',
      params.toString(),
      () => this.http.get<CashFlowDto>(`${this.apiUrl}api/accounts/cash-flow`, { params })
    );
  }

  getGstSummary(filter: AccountsFilterParams = {}): Observable<any> {
    const params = this.buildParams(filter);
    return this.sessionCache.getOrFetch(
      'accounts:gst-summary',
      params.toString(),
      () => this.http.get<any>(`${this.apiUrl}api/accounts/gst-summary`, { params })
    );
  }

  getLedger(filter: AccountsFilterParams & { accountCode?: string; page?: number; pageSize?: number } = {}): Observable<any> {
    let params = this.buildParams(filter);
    if (filter.accountCode) params = params.set('accountCode', filter.accountCode);
    if (filter.page) params = params.set('page', String(filter.page));
    if (filter.pageSize) params = params.set('pageSize', String(filter.pageSize));
    return this.sessionCache.getOrFetch(
      'accounts:ledger',
      params.toString(),
      () => this.http.get<any>(`${this.apiUrl}api/accounts/ledger`, { params })
    );
  }

  getPurchaseRegister(filter: AccountsFilterParams & { page?: number; pageSize?: number } = {}): Observable<any> {
    let params = this.buildParams(filter);
    if (filter.page) params = params.set('page', String(filter.page));
    if (filter.pageSize) params = params.set('pageSize', String(filter.pageSize));
    return this.sessionCache.getOrFetch(
      'accounts:purchase-register',
      params.toString(),
      () => this.http.get<any>(`${this.apiUrl}api/accounts/purchase-register`, { params })
    );
  }

  getSalesRegister(filter: AccountsFilterParams & { page?: number; pageSize?: number } = {}): Observable<any> {
    let params = this.buildParams(filter);
    if (filter.page) params = params.set('page', String(filter.page));
    if (filter.pageSize) params = params.set('pageSize', String(filter.pageSize));
    return this.sessionCache.getOrFetch(
      'accounts:sales-register',
      params.toString(),
      () => this.http.get<any>(`${this.apiUrl}api/accounts/sales-register`, { params })
    );
  }

  getStockValuation(filter: AccountsFilterParams = {}): Observable<any> {
    const params = this.buildParams(filter);
    return this.sessionCache.getOrFetch(
      'accounts:stock-valuation',
      params.toString(),
      () => this.http.get<any>(`${this.apiUrl}api/accounts/stock-valuation`, { params })
    );
  }

  getProductProfitability(filter: AccountsFilterParams = {}): Observable<any> {
    const params = this.buildParams(filter);
    return this.sessionCache.getOrFetch(
      'accounts:product-profitability',
      params.toString(),
      () => this.http.get<any>(`${this.apiUrl}api/accounts/product-profitability`, { params })
    );
  }

  getCustomerDues(filter: AccountsFilterParams = {}): Observable<any> {
    const params = this.buildParams(filter);
    return this.sessionCache.getOrFetch(
      'accounts:customer-dues',
      params.toString(),
      () => this.http.get<any>(`${this.apiUrl}api/accounts/customer-dues`, { params })
    );
  }

  getSupplierDues(filter: AccountsFilterParams = {}): Observable<any> {
    const params = this.buildParams(filter);
    return this.sessionCache.getOrFetch(
      'accounts:supplier-dues',
      params.toString(),
      () => this.http.get<any>(`${this.apiUrl}api/accounts/supplier-dues`, { params })
    );
  }

  getExpenseCategories(): Observable<ExpenseCategoryDto[]> {
    return this.sessionCache.getOrFetch('accounts:expense-categories', 'all', () =>
      this.http.get<ExpenseCategoryDto[]>(`${this.apiUrl}api/accounts/expense-categories`)
    );
  }

  getExpenses(filter: AccountsFilterParams = {}): Observable<{ totalCount: number; items: ExpenseItemDto[] }> {
    const params = this.buildParams(filter);
    return this.sessionCache.getOrFetch(
      'accounts:expenses',
      params.toString(),
      () => this.http.get<{ totalCount: number; items: ExpenseItemDto[] }>(`${this.apiUrl}api/accounts/expenses`, { params })
    );
  }

  createExpense(payload: CreateExpenseRequest): Observable<ExpenseItemDto> {
    return this.http.post<ExpenseItemDto>(`${this.apiUrl}api/accounts/expenses`, payload).pipe(
      tap(() => this.invalidateAll())
    );
  }

  exportReport(report: string, format: 'xlsx' | 'pdf', filter: AccountsFilterParams = {}): Observable<Blob> {
    const params = this.buildParams(filter).set('report', report).set('format', format);
    return this.http.get(`${this.apiUrl}api/accounts/export`, { params, responseType: 'blob' });
  }

  invalidateAll(): void {
    this.sessionCache.invalidatePrefix('accounts:');
  }
}
