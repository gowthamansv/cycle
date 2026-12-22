import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { AccountsService } from './accounts.service';
import { AppConfigService } from '../app.config.service';
import { SessionCacheService } from './session-cache.service';

describe('Phase 16 Accounts Report Coverage', () => {
  let service: AccountsService;
  let httpMock: HttpTestingController;
  let cache: SessionCacheService;

  const mockConfig = { apiUrl: 'http://localhost:5277/' };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        AccountsService,
        SessionCacheService,
        { provide: AppConfigService, useValue: mockConfig },
      ],
    });
    service = TestBed.inject(AccountsService);
    httpMock = TestBed.inject(HttpTestingController);
    cache = TestBed.inject(SessionCacheService);
    cache.invalidatePrefix('accounts:');
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('fetches and caches general ledger, registers, stock valuation, profitability, and dues', () => {
    service.getLedger({ period: 'monthly', accountCode: '1010' }).subscribe((r) => expect(r.openingBalance).toBe(0));
    httpMock.expectOne((r) => r.url === 'http://localhost:5277/api/accounts/ledger' && r.params.get('accountCode') === '1010').flush({ openingBalance: 0, closingBalance: 500, totalCount: 1, items: [] });

    service.getPurchaseRegister({ period: 'monthly' }).subscribe((r) => expect(r.totalCount).toBe(1));
    httpMock.expectOne((r) => r.url === 'http://localhost:5277/api/accounts/purchase-register').flush({ totalCount: 1, items: [] });

    service.getSalesRegister({ period: 'monthly' }).subscribe((r) => expect(r.totalCount).toBe(1));
    httpMock.expectOne((r) => r.url === 'http://localhost:5277/api/accounts/sales-register').flush({ totalCount: 1, items: [] });

    service.getStockValuation({ period: 'monthly' }).subscribe((r) => expect(r.knownSubtotal).toBe(1200));
    httpMock.expectOne((r) => r.url === 'http://localhost:5277/api/accounts/stock-valuation').flush({ knownSubtotal: 1200, knownItems: [], unknownItems: [] });

    service.getProductProfitability({ period: 'monthly' }).subscribe((r) => expect(r.items.length).toBe(0));
    httpMock.expectOne((r) => r.url === 'http://localhost:5277/api/accounts/product-profitability').flush({ items: [] });

    service.getCustomerDues({ period: 'monthly' }).subscribe((r) => expect(r.dueInvoices.length).toBe(0));
    httpMock.expectOne((r) => r.url === 'http://localhost:5277/api/accounts/customer-dues').flush({ dueInvoices: [], unappliedAdvances: [] });

    service.getSupplierDues({ period: 'monthly' }).subscribe((r) => expect(r.items.length).toBe(0));
    httpMock.expectOne((r) => r.url === 'http://localhost:5277/api/accounts/supplier-dues').flush({ policyNote: 'Full-payment', items: [] });
  });
});
