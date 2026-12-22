import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { AppConfigService } from '../app.config.service';
import { AppNotificationService } from '../common/services/notification.service';
import { AccountsService } from './accounts.service';
import { SessionCacheService } from './session-cache.service';
import { AccountsDashboardComponent } from '../pages/accounts/accounts-dashboard.component';

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

describe('Phase 13 Accounts, Finance & GST', () => {
  let httpMock: HttpTestingController;
  let accountsService: AccountsService;
  let sessionCache: SessionCacheService;

  const mockConfig = { apiUrl: 'http://localhost:5277/' };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AppConfigService, useValue: mockConfig },
        { provide: AppNotificationService, useValue: { showSuccess: () => {}, showError: () => {} } },
      ],
    });

    httpMock = TestBed.inject(HttpTestingController);
    accountsService = TestBed.inject(AccountsService);
    sessionCache = TestBed.inject(SessionCacheService);
    sessionCache.clearAll();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('caches dashboard and invalidates accounts cache after createExpense', () => {
    accountsService.getDashboard({ period: 'monthly' }).subscribe();
    httpMock.expectOne((r) => r.url === 'http://localhost:5277/api/accounts/dashboard').flush({
      fromDate: '2026-12-01',
      toDate: '2026-12-18',
      period: 'monthly',
      asOfUtc: '',
      recordedSalesExclTax: 1000,
      recordedPurchases: 1500,
      recordedExpenses: 0,
      knownStockValue: 1200,
      outstandingReceivable: 0,
      inputTaxRecorded: 0,
      outputTaxProvisional: 150,
      grossRecordedProfit: 700,
      netRecordedProfit: 700,
      completeness: { hasUnknownCost: false, unknownStockCount: 0, unknownInvoiceCount: 0, hasRecordedExpenses: false, profitBlocked: false, warnings: [] },
    });

    // Cached hit
    accountsService.getDashboard({ period: 'monthly' }).subscribe();
    httpMock.expectNone('http://localhost:5277/api/accounts/dashboard');

    accountsService.createExpense({ categoryId: 'c1', description: 'Power', amount: 100, paymentMethod: 'Cash' }).subscribe();
    httpMock.expectOne('http://localhost:5277/api/accounts/expenses').flush({});

    // Cache invalidated
    accountsService.getDashboard({ period: 'monthly' }).subscribe();
    httpMock.expectOne((r) => r.url === 'http://localhost:5277/api/accounts/dashboard').flush({});
  });

  it('renders Blocked and Unavailable when profit or stock value is null', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [AccountsDashboardComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AppConfigService, useValue: mockConfig },
        { provide: AppNotificationService, useValue: { showSuccess: () => {}, showError: () => {} } },
      ],
    });

    const localHttp = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AccountsDashboardComponent);
    fixture.detectChanges();

    localHttp.expectOne('http://localhost:5277/api/accounts/expense-categories').flush([]);
    localHttp.expectOne((r) => r.url === 'http://localhost:5277/api/accounts/dashboard').flush({
      fromDate: '2026-12-01',
      toDate: '2026-12-18',
      period: 'monthly',
      asOfUtc: '',
      recordedSalesExclTax: 500,
      recordedPurchases: 0,
      recordedExpenses: 0,
      knownStockValue: null,
      outstandingReceivable: 0,
      inputTaxRecorded: 0,
      outputTaxProvisional: 90,
      grossRecordedProfit: null,
      netRecordedProfit: null,
      completeness: {
        hasUnknownCost: true,
        unknownStockCount: 1,
        unknownInvoiceCount: 1,
        hasRecordedExpenses: false,
        profitBlocked: true,
        warnings: ['1 inventory SKU(s) have Unknown historical valuation.'],
      },
    });
    localHttp.expectOne((r) => r.url === 'http://localhost:5277/api/accounts/trial-balance').flush({
      fromDate: '2026-12-01',
      toDate: '2026-12-18',
      asOfUtc: '',
      rows: [],
      totalClosingDebit: 0,
      totalClosingCredit: 0,
      isBalanced: true,
      headerLineDiscrepancyCount: 0,
      completeness: { hasUnknownCost: true, unknownStockCount: 1, unknownInvoiceCount: 1, hasRecordedExpenses: false, profitBlocked: true, warnings: [] },
    });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Unavailable (Unknown Cost)');
    expect(text).toContain('Blocked');
    expect(text).toContain('Unknown historical valuation');
    localHttp.verify();
  });
});
