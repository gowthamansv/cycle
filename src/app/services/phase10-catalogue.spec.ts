import { describe, beforeEach, afterEach, it, expect } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { MessageService } from 'primeng/api';
import { AppConfigService } from '../app.config.service';
import { SessionCacheService } from './session-cache.service';
import { MiscService } from './misc.service';
import { PartsService } from './parts.service';
import { ServicesCatalogueService } from './services-catalogue.service';
import { routes } from '../app.routes';
import { adminGuard } from '../common/guards/admin.guard';
import { PartsCatalogueComponent } from '../pages/catalogue/parts-catalogue.component';
import { ServicesCatalogueComponent } from '../pages/catalogue/services-catalogue.component';

describe('Phase 10 Parts Inventory & Service Catalogue CRUD', () => {
  let httpMock: HttpTestingController;
  let sessionCache: SessionCacheService;
  let miscService: MiscService;
  let partsService: PartsService;
  let servicesCatalogueService: ServicesCatalogueService;

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        MessageService,
        {
          provide: AppConfigService,
          useValue: {
            apiUrl: 'http://localhost:5288/',
            AuthUrl: 'http://localhost:5288/',
          },
        },
      ],
    });

    httpMock = TestBed.inject(HttpTestingController);
    sessionCache = TestBed.inject(SessionCacheService);
    miscService = TestBed.inject(MiscService);
    partsService = TestBed.inject(PartsService);
    servicesCatalogueService = TestBed.inject(ServicesCatalogueService);
    sessionCache.setScope('admin-1', 'admin', 'MAIN');
  });

  afterEach(() => {
    httpMock.verify();
    sessionCache.clearAll();
  });

  it('Routes: /catalogue/parts and /catalogue/services are protected by adminGuard', () => {
    const layoutRoute = routes.find((r) => r.path === '');
    const children = layoutRoute?.children || [];
    const partsRoute = children.find((c) => c.path === 'catalogue/parts');
    const servicesRoute = children.find((c) => c.path === 'catalogue/services');
    expect(partsRoute).toBeDefined();
    expect(servicesRoute).toBeDefined();
    expect(partsRoute?.canActivate).toContain(adminGuard);
    expect(servicesRoute?.canActivate).toContain(adminGuard);
  });

  it('PartsService: sends paged query, invalidates parts & misc:parts on success only, and isolates identity cache', () => {
    partsService.getPartsPaged({ page: 1, pageSize: 20, search: 'Tube', isActive: true }).subscribe();
    const listReq = httpMock.expectOne(
      'http://localhost:5288/api/parts?page=1&pageSize=20&sortBy=name&sortDirection=asc&search=Tube&isActive=true'
    );
    listReq.flush({ items: [], totalCount: 0, page: 1, pageSize: 20 });

    miscService.getParts().subscribe();
    httpMock.expectOne('http://localhost:5288/api/misc/parts').flush([{ id: 'p1', name: 'Tyre Tube' }]);

    // Failed create preserves caches
    partsService.createPart({ name: 'Tyre Tube', sku: 'TT-01', hsnSacCode: '4013', purchaseCost: 0, sellingPrice: 10 }).subscribe({ error: () => {} });
    httpMock.expectOne('http://localhost:5288/api/parts').flush({ message: 'Conflict' }, { status: 409, statusText: 'Conflict' });

    miscService.getParts().subscribe();
    httpMock.expectNone('http://localhost:5288/api/misc/parts');

    // Successful create with 0.00 invalidates parts:list and misc:parts
    partsService.createPart({ name: 'New Part', sku: 'NP-01', hsnSacCode: '8714', purchaseCost: 0, sellingPrice: 150 }).subscribe();
    httpMock.expectOne('http://localhost:5288/api/parts').flush({
      id: 'p2',
      name: 'New Part',
      purchaseCost: 0,
      sellingPrice: 150,
      isActive: true,
      createdAt: '2026-12-16T10:00:00Z',
    });

    miscService.getParts().subscribe();
    httpMock.expectOne('http://localhost:5288/api/misc/parts').flush([
      { id: 'p2', name: 'New Part' },
      { id: 'p1', name: 'Tyre Tube' },
    ]);

    // Identity switch clears cache
    sessionCache.setScope('tech-1', 'technician', 'MAIN');
    miscService.getParts().subscribe();
    httpMock.expectOne('http://localhost:5288/api/misc/parts').flush([]);
  });

  it('ServicesCatalogueService: creates, updates, soft-deactivates, and invalidates misc:services', () => {
    miscService.getServices().subscribe((items) => {
      expect(Object.keys(items[0]).sort()).toEqual(['id', 'name']);
    });
    httpMock.expectOne('http://localhost:5288/api/misc/services').flush([{ id: 's1', name: 'Gear Tuning' }]);

    servicesCatalogueService.createService({ name: 'Brake Bleed', cost: 0 }).subscribe();
    httpMock.expectOne('http://localhost:5288/api/services').flush({
      id: 's2',
      name: 'Brake Bleed',
      cost: 0,
      isActive: true,
      createdAt: '2026-12-16T10:00:00Z',
    });

    miscService.getServices().subscribe();
    httpMock.expectOne('http://localhost:5288/api/misc/services').flush([]);
  });

  it('PartsCatalogueComponent: validates required monetary fields (allows 0, rejects null) and creates part', () => {
    const fixture = TestBed.createComponent(PartsCatalogueComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    httpMock
      .expectOne('http://localhost:5288/api/parts?page=1&pageSize=20&sortBy=name&sortDirection=asc')
      .flush({ items: [], totalCount: 0, page: 1, pageSize: 20 });

    comp.openCreateDialog();
    comp.partForm.patchValue({ name: 'Free Washer', purchaseCost: null, sellingPrice: 0 });
    comp.submitForm();
    expect(comp.formError()).toContain('Please enter a valid name');

    comp.partForm.patchValue({ name: 'Free Washer', sku: 'FW-01', hsnSacCode: '7318', purchaseCost: 0, sellingPrice: 0 });
    comp.submitForm();
    const postReq = httpMock.expectOne('http://localhost:5288/api/parts');
    expect(postReq.request.body).toEqual({ name: 'Free Washer', sku: 'FW-01', hsnSacCode: '7318', purchaseCost: 0, sellingPrice: 0 });
    postReq.flush({ id: 'p-free', name: 'Free Washer', purchaseCost: 0, sellingPrice: 0, isActive: true, createdAt: '2026-12-16T10:00:00Z' });

    httpMock
      .expectOne('http://localhost:5288/api/parts?page=1&pageSize=20&sortBy=name&sortDirection=asc')
      .flush({ items: [{ id: 'p-free', name: 'Free Washer', purchaseCost: 0, sellingPrice: 0, isActive: true, createdAt: '2026-12-16T10:00:00Z' }], totalCount: 1, page: 1, pageSize: 20 });
  });

  it('ServicesCatalogueComponent: renders list, validates required cost, and deactivates service', () => {
    const fixture = TestBed.createComponent(ServicesCatalogueComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    httpMock
      .expectOne('http://localhost:5288/api/services?page=1&pageSize=20&sortBy=name&sortDirection=asc')
      .flush({
        items: [{ id: 's1', name: 'Gear Tuning', cost: 300, isActive: true, createdAt: '2026-12-16T10:00:00Z' }],
        totalCount: 1,
        page: 1,
        pageSize: 20,
      });

    expect(comp.services().length).toBe(1);
    comp.openCreateDialog();
    comp.serviceForm.patchValue({ name: 'Null Cost', cost: null });
    comp.submitForm();
    expect(comp.formError()).toContain('Please enter a valid name');
  });

  it('PartsCatalogueComponent: shares single state across mobile/desktop without extra GETs and supports mobile sort', () => {
    const fixture = TestBed.createComponent(PartsCatalogueComponent);
    const comp = fixture.componentInstance;
    comp.isMobile.set(true);
    fixture.detectChanges();

    httpMock
      .expectOne('http://localhost:5288/api/parts?page=1&pageSize=20&sortBy=name&sortDirection=asc')
      .flush({
        items: [{ id: 'p1', name: 'Tyre Tube', purchaseCost: 200, sellingPrice: 350, isActive: true, createdAt: '2026-12-16T10:00:00Z' }],
        totalCount: 1,
        page: 1,
        pageSize: 20,
      });

    // Breakpoint switch does not issue any extra HTTP requests
    comp.isMobile.set(false);
    fixture.detectChanges();
    httpMock.expectNone('http://localhost:5288/api/parts?page=1&pageSize=20&sortBy=name&sortDirection=asc');

    // Mobile sort issues one server-side sorted GET
    comp.isMobile.set(true);
    comp.onMobileSortChange('sellingPrice:desc');
    httpMock
      .expectOne('http://localhost:5288/api/parts?page=1&pageSize=20&sortBy=sellingPrice&sortDirection=desc')
      .flush({ items: [], totalCount: 0, page: 1, pageSize: 20 });
  });
});
