import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TicketService } from './ticket.service';
import { AppConfigService } from '../app.config.service';
import { SessionCacheService } from './session-cache.service';

describe('Phase 17.4 Ticket Parts Reservation & Consumption', () => {
  let ticketService: TicketService;
  let httpMock: HttpTestingController;
  let cache: SessionCacheService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AppConfigService, useValue: { apiUrl: 'http://localhost:5288/' } },
      ],
    });
    ticketService = TestBed.inject(TicketService);
    httpMock = TestBed.inject(HttpTestingController);
    cache = TestBed.inject(SessionCacheService);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('fetches authoritative ticket parts via GET /api/tickets/{id}/parts', () => {
    let resultCount = 0;
    ticketService.getTicketParts('t-174').subscribe((res) => {
      resultCount = res.parts.length;
    });

    const req = httpMock.expectOne('http://localhost:5288/api/tickets/t-174/parts');
    expect(req.request.method).toBe('GET');
    req.flush({
      ticketId: 't-174',
      isLocked: false,
      parts: [
        {
          id: 'tp-1',
          ticketId: 't-174',
          productId: 'p-1',
          productName: 'Brake Pad',
          unitPrice: 250,
          gstRate: 5,
          quantity: 2,
          reservedQuantity: 2,
          consumedQuantity: 0,
          releasedQuantity: 0,
          lineStatus: 'Reserved',
          physicalStock: 30,
          totalReservedStock: 2,
          availableStock: 28,
        },
      ],
      usageEvents: [],
    });

    expect(resultCount).toBe(1);
  });

  it('posts confirm-use with idempotencyKey and invalidates inventory and accounts caches', () => {
    const spy = vi.spyOn(cache, 'invalidatePrefix');

    ticketService.confirmPartUse('t-174', 'tp-1', 1, 'idem-174-1').subscribe();

    const req = httpMock.expectOne('http://localhost:5288/api/tickets/t-174/parts/tp-1/confirm-use');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ quantity: 1, idempotencyKey: 'idem-174-1' });
    req.flush({
      usageEvent: {
        id: 'ev-1',
        ticketPartId: 'tp-1',
        ticketId: 't-174',
        productId: 'p-1',
        quantity: 1,
        inventoryTransactionId: 'tx-1',
        costValuationStatus: 'Restricted',
        confirmedByUserId: 'u-tech',
        confirmedAt: '2026-12-20T13:00:00Z',
        idempotencyKey: 'idem-174-1',
        idempotentReplay: false,
      },
      parts: [],
    });

    expect(spy).toHaveBeenCalledWith('inventory:');
    expect(spy).toHaveBeenCalledWith('accounts:');
  });
});
