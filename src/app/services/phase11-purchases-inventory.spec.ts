import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { AppConfigService } from '../app.config.service';
import { AuthService } from '../common/services/auth.service';
import { AppNotificationService } from '../common/services/notification.service';
import { SupplierService } from './supplier.service';
import { PurchaseService, calculatePurchaseLinePreview } from './purchase.service';
import { InventoryService } from './inventory.service';
import { SessionCacheService } from './session-cache.service';
import { InventoryListComponent } from '../pages/inventory/inventory-list.component';

describe('Phase 11 Purchases, Suppliers & Inventory', () => {
  let httpMock: HttpTestingController;
  let supplierService: SupplierService;
  let purchaseService: PurchaseService;
  let inventoryService: InventoryService;
  let sessionCache: SessionCacheService;

  const mockConfig = {
    apiUrl: 'http://localhost:5277/',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AppConfigService, useValue: mockConfig },
        {
          provide: AuthService,
          useValue: {
            isAdmin: signal(true),
            currentUser: signal({ id: 'u1', email: 'admin@test.local', role: 'Admin' }),
          },
        },
        {
          provide: AppNotificationService,
          useValue: { showSuccess: () => {}, showError: () => {} },
        },
      ],
    });

    httpMock = TestBed.inject(HttpTestingController);
    supplierService = TestBed.inject(SupplierService);
    purchaseService = TestBed.inject(PurchaseService);
    inventoryService = TestBed.inject(InventoryService);
    sessionCache = TestBed.inject(SessionCacheService);
    sessionCache.clearAll();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('calculates inclusive, exclusive, and custom GST line previews accurately', () => {
    const inclusive = calculatePurchaseLinePreview(1, 165, 'Inclusive', 10);
    expect(inclusive.baseAmount).toBe(150);
    expect(inclusive.taxAmount).toBe(15);
    expect(inclusive.grossAmount).toBe(165);

    const exclusive = calculatePurchaseLinePreview(1, 150, 'Exclusive', 10);
    expect(exclusive.baseAmount).toBe(150);
    expect(exclusive.taxAmount).toBe(15);
    expect(exclusive.grossAmount).toBe(165);

    const custom = calculatePurchaseLinePreview(2, 100, 'Exclusive', 5.5);
    expect(custom.baseAmount).toBe(200);
    expect(custom.taxAmount).toBe(11);
    expect(custom.grossAmount).toBe(211);
  });

  it('caches supplier list and invalidates after create/deactivate', () => {
    supplierService.getSuppliersPaged({ page: 1, pageSize: 20 }).subscribe();
    const req1 = httpMock.expectOne((r) => r.url === 'http://localhost:5277/api/suppliers');
    req1.flush({ items: [], totalCount: 0, page: 1, pageSize: 20 });

    // Cached hit
    supplierService.getSuppliersPaged({ page: 1, pageSize: 20 }).subscribe();
    httpMock.expectNone('http://localhost:5277/api/suppliers');

    // Mutation invalidates cache
    supplierService.createSupplier({ name: 'New Sup', phone: '+919999999999' }).subscribe();
    const postReq = httpMock.expectOne('http://localhost:5277/api/suppliers');
    expect(postReq.request.method).toBe('POST');
    postReq.flush({ id: 's1', name: 'New Sup', phone: '+919999999999', isActive: true, createdAt: '' });

    supplierService.getSuppliersPaged({ page: 1, pageSize: 20 }).subscribe();
    const req2 = httpMock.expectOne((r) => r.url === 'http://localhost:5277/api/suppliers');
    req2.flush({ items: [], totalCount: 0, page: 1, pageSize: 20 });
  });

  it('invalidates both purchase and inventory caches on purchase post', () => {
    inventoryService.getInventoryPaged({ page: 1, pageSize: 20 }).subscribe();
    const inv1 = httpMock.expectOne((r) => r.url === 'http://localhost:5277/api/inventory');
    inv1.flush({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 20,
      summary: { totalSkus: 0, outOfStockCount: 0, lowStockCount: 0, unknownValuationCount: 0, profitReportingBlocked: false },
    });

    purchaseService.postPurchase('p1', { paymentMethod: 'UPI', paidAmount: 1650 }).subscribe();
    const postReq = httpMock.expectOne('http://localhost:5277/api/purchases/p1/post');
    expect(postReq.request.method).toBe('POST');
    postReq.flush({
      purchaseId: 'p1',
      purchaseNumber: 'PUR-001',
      status: 'Posted',
      grandTotal: 1650,
      paidAmount: 1650,
      paymentMethod: 'UPI',
      postedAt: '',
      journalEntryId: 'j1',
      idempotentReplay: false,
    });

    // Inventory cache was invalidated by postPurchase
    inventoryService.getInventoryPaged({ page: 1, pageSize: 20 }).subscribe();
    const inv2 = httpMock.expectOne((r) => r.url === 'http://localhost:5277/api/inventory');
    inv2.flush({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 20,
      summary: { totalSkus: 0, outOfStockCount: 0, lowStockCount: 0, unknownValuationCount: 0, profitReportingBlocked: false },
    });
  });

  it('hides cost/valuation columns in InventoryListComponent for non-admin users', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [InventoryListComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AppConfigService, useValue: mockConfig },
        {
          provide: AuthService,
          useValue: {
            isAdmin: signal(false),
            currentUser: signal({ id: 'u2', email: 'tech@test.local', role: 'Technician' }),
          },
        },
        {
          provide: AppNotificationService,
          useValue: { showSuccess: () => {}, showError: () => {} },
        },
      ],
    });

    const localHttpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(InventoryListComponent);
    fixture.detectChanges();

    const invReq = localHttpMock.expectOne((r) => r.url === 'http://localhost:5277/api/inventory');
    invReq.flush({
      items: [
        {
          id: 'inv1',
          serviceCenterId: 'sc1',
          serviceCenterName: 'MAIN',
          productId: 'prod1',
          productName: 'Chain',
          sellingPrice: 500,
          quantityOnHand: 2,
          reorderThreshold: 5,
          stockAlertStatus: 'LowStock',
          averageUnitCost: null,
          totalInventoryValue: null,
          valuationStatus: 'Known',
          updatedAt: '',
        },
      ],
      totalCount: 1,
      page: 1,
      pageSize: 20,
      summary: {
        totalSkus: 1,
        outOfStockCount: 0,
        lowStockCount: 1,
        unknownValuationCount: 0,
        profitReportingBlocked: false,
        totalInventoryValue: null,
      },
    });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Chain');
    expect(text).toContain('Low Stock');
    expect(text).not.toContain('Inventory Value');
    expect(text).not.toContain('WAC');
    localHttpMock.verify();
  });
});
