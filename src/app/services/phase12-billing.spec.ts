import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { signal } from '@angular/core';
import { AuthService } from '../common/services/auth.service';
import { AppConfigService } from '../app.config.service';
import { AppNotificationService } from '../common/services/notification.service';
import { BillingService, calculateBillingLinePreview } from './billing.service';
import { InventoryService } from './inventory.service';
import { SessionCacheService } from './session-cache.service';
import { PaymentsListComponent } from '../pages/payments/payments-list.component';
import { MiscService } from './misc.service';
import { of } from 'rxjs';

describe('Phase 12 Workshop Billing, Invoices & Payments', () => {
  let httpMock: HttpTestingController;
  let billingService: BillingService;
  let inventoryService: InventoryService;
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
    billingService = TestBed.inject(BillingService);
    inventoryService = TestBed.inject(InventoryService);
    sessionCache = TestBed.inject(SessionCacheService);
    sessionCache.clearAll();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('calculates exclusive, inclusive, discount, and zero-tax billing previews', () => {
    const excl = calculateBillingLinePreview(2, 250, 50, 'Exclusive', 12);
    expect(excl.taxableValue).toBe(450);
    expect(excl.taxAmount).toBe(54);
    expect(excl.totalAmount).toBe(504);

    const incl = calculateBillingLinePreview(1, 118, 0, 'Inclusive', 18);
    expect(incl.taxableValue).toBe(100);
    expect(incl.taxAmount).toBe(18);
    expect(incl.totalAmount).toBe(118);

    const zero = calculateBillingLinePreview(3, 100, 0, 'Exclusive', 0);
    expect(zero.taxableValue).toBe(300);
    expect(zero.taxAmount).toBe(0);
    expect(zero.totalAmount).toBe(300);
  });

  it('invalidates invoice, inventory, and advance caches on issueInvoice', () => {
    inventoryService.getInventoryPaged({ page: 1, pageSize: 20 }).subscribe();
    httpMock.expectOne((r) => r.url === 'http://localhost:5277/api/inventory').flush({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 20,
      summary: { totalSkus: 0, outOfStockCount: 0, lowStockCount: 0, unknownValuationCount: 0, profitReportingBlocked: false },
    });

    billingService.issueInvoice('inv-1', 'k1').subscribe();
    const issueReq = httpMock.expectOne('http://localhost:5277/api/invoices/inv-1/issue');
    expect(issueReq.request.method).toBe('POST');
    issueReq.flush({
      invoiceId: 'inv-1',
      invoiceNumber: 'MAIN-000001',
      invoiceStatus: 'Issued',
      paymentStatus: 'Unpaid',
      grandTotal: 1150,
      advanceAppliedAmount: 0,
      paidAmount: 0,
      dueAmount: 1150,
      hasUnknownCost: false,
      issuedAt: '',
      idempotentReplay: false,
    });

    inventoryService.getInventoryPaged({ page: 1, pageSize: 20 }).subscribe();
    httpMock.expectOne((r) => r.url === 'http://localhost:5277/api/inventory').flush({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 20,
      summary: { totalSkus: 0, outOfStockCount: 0, lowStockCount: 0, unknownValuationCount: 0, profitReportingBlocked: false },
    });
  });

  it('renders invoices and unknown-cost badge in PaymentsListComponent', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [PaymentsListComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AppConfigService, useValue: mockConfig },
        { provide: AppNotificationService, useValue: { showSuccess: () => {}, showError: () => {} } },
        { provide: MiscService, useValue: { getParts: () => of([]) } },
        { provide: AuthService, useValue: { isAdmin: signal(true), canApplyDiscounts: signal(true), canGenerateInvoices: signal(true) } },
      ],
    });

    const localHttp = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(PaymentsListComponent);
    fixture.detectChanges();

    const req = localHttp.expectOne((r) => r.url === 'http://localhost:5277/api/invoices');
    req.flush({
      items: [
        {
          id: 'inv-1',
          ticketId: 't-1',
          ticketNumber: 'TKT-001',
          serviceCenterId: 'sc-1',
          serviceCenterName: 'MAIN',
          invoiceNumber: 'MAIN-000001',
          customerName: 'Aarav',
          customerPhone: '+919999999999',
          subTotal: 1000,
          discountAmount: 0,
          taxableAmount: 1000,
          totalTaxAmount: 150,
          grandTotal: 1150,
          advanceAppliedAmount: 200,
          paidAmount: 200,
          dueAmount: 950,
          invoiceStatus: 'PartiallyPaid',
          paymentStatus: 'PartiallyPaid',
          hasUnknownCost: true,
          createdAt: '',
        },
      ],
      totalCount: 1,
      page: 1,
      pageSize: 20,
    });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('MAIN-000001');
    expect(text).toContain('Aarav');
    expect(text).toContain('Unknown Cost');
    expect(text).toContain('Settle');
    localHttp.verify();
  });
});
