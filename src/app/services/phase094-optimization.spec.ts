import { describe, beforeEach, afterEach, it, expect } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Subject, of, throwError } from 'rxjs';
import { AppConfigService } from '../app.config.service';
import { SessionCacheService } from './session-cache.service';
import { MiscService } from './misc.service';
import { DashboardService } from './dashboard.service';
import { TicketService } from './ticket.service';
import { CycleService } from './cycle.service';
import { UserService } from './user.service';
import { ServiceDashboardComponent } from '../pages/service-dashboard/service-dashboard.component';

describe('Phase 09.4 Optimization, Session Caching & Paged Contracts', () => {
  let httpMock: HttpTestingController;
  let sessionCache: SessionCacheService;
  let miscService: MiscService;
  let dashboardService: DashboardService;
  let ticketService: TicketService;
  let cycleService: CycleService;
  let userService: UserService;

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
    dashboardService = TestBed.inject(DashboardService);
    ticketService = TestBed.inject(TicketService);
    cycleService = TestBed.inject(CycleService);
    userService = TestBed.inject(UserService);
    sessionCache.setScope('admin-1', 'admin', 'MAIN');
  });

  afterEach(() => {
    httpMock.verify();
    sessionCache.clearAll();
  });

  it('SessionCacheService: coalesces concurrent identical GETs, evicts errors for retry, and isolates scopes', () => {
    let fetchCount = 0;
    const subject = new Subject<string>();
    const results: string[] = [];

    sessionCache.getOrFetch('misc:statuses', 'all', () => {
      fetchCount++;
      return subject.asObservable();
    }).subscribe((v) => results.push(v));

    sessionCache.getOrFetch('misc:statuses', 'all', () => {
      fetchCount++;
      return subject.asObservable();
    }).subscribe((v) => results.push(v));

    expect(fetchCount).toBe(1);
    subject.next('ok');
    subject.complete();
    expect(results).toEqual(['ok', 'ok']);

    // Scope change isolates cache
    sessionCache.setScope('tech-2', 'user', 'MAIN');
    let techVal = '';
    sessionCache.getOrFetch('misc:statuses', 'all', () => of('tech-ok')).subscribe((v) => (techVal = v));
    expect(techVal).toBe('tech-ok');

    // Error does not stick in cache; retry succeeds
    let errCalls = 0;
    sessionCache.getOrFetch('misc:priorities', 'all', () => {
      errCalls++;
      return throwError(() => new Error('boom'));
    }).subscribe({ error: () => {} });
    expect(errCalls).toBe(1);

    let retryVal = '';
    sessionCache.getOrFetch('misc:priorities', 'all', () => {
      errCalls++;
      return of('recovered');
    }).subscribe((v) => (retryVal = v));
    expect(errCalls).toBe(2);
    expect(retryVal).toBe('recovered');
  });

  it('SessionCacheService: rejects late in-flight response after clearAll (logout)', () => {
    const inFlight$ = new Subject<string>();
    sessionCache.getOrFetch('users:directory', 'all', () => inFlight$.asObservable()).subscribe();

    // Simulate logout before response returns
    sessionCache.clearAll();
    inFlight$.next('stale-user-list');
    inFlight$.complete();

    // Next session must re-fetch instead of reading stale value
    let freshCalls = 0;
    sessionCache.setScope('admin-2', 'admin', 'MAIN');
    sessionCache.getOrFetch('users:directory', 'all', () => {
      freshCalls++;
      return of('fresh-user-list');
    }).subscribe();
    expect(freshCalls).toBe(1);
  });

  it('MiscService: sends explicit bounded search & limit=50 and caches by query', () => {
    miscService.searchCustomers('  Trek  ', 50).subscribe();
    const req = httpMock.expectOne('http://localhost:5288/api/misc/customers?search=Trek&limit=50');
    expect(req.request.method).toBe('GET');
    req.flush([{ id: 'c1', name: 'Trek Rider', phoneNumber: '+919999999999' }]);

    // Second identical call hits session cache (0 HTTP)
    miscService.searchCustomers('trek', 50).subscribe();
    httpMock.expectNone('http://localhost:5288/api/misc/customers?search=trek&limit=50');
  });

  it('TicketService: sends paged=true, pageSize=20, filters, and invalidates workload + dashboard on complete', () => {
    ticketService
      .getTicketsPaged({
        page: 2,
        pageSize: 20,
        customerId: 'cust-1',
        statusId: 'st-1',
        sortBy: 'createdAt',
        sortDir: 'desc',
      })
      .subscribe();

    const req = httpMock.expectOne(
      'http://localhost:5288/api/tickets?paged=true&page=2&pageSize=20&statusId=st-1&customerId=cust-1&sortBy=createdAt&sortDir=desc'
    );
    expect(req.request.method).toBe('GET');
    req.flush({
      items: [],
      totalCount: 45,
      statusCounts: { New: 10, Completed: 35 },
      page: 2,
      pageSize: 20,
    });

    // Complete ticket invalidates workload and marks dashboard dirty without firing extra GETs
    userService.getWorkload().subscribe();
    httpMock.expectOne('http://localhost:5288/api/users/workload').flush([]);

    ticketService.completeTicket('t-1', { finalAmount: 100 }).subscribe();
    httpMock.expectOne('http://localhost:5288/api/tickets/t-1/complete').flush({
      ticketId: 't-1',
      statusId: 'st-comp',
      status: 'Completed',
      finalAmount: 100,
      completedAt: '2026-12-16T00:00:00Z',
      completedBy: 'admin-1',
      isLocked: true,
      serviceHistoryId: 'sh-1',
    });

    expect(dashboardService.consumeSummaryDirty()).toBe(true);
    // Workload was invalidated so next getWorkload fetches again
    userService.getWorkload().subscribe();
    httpMock.expectOne('http://localhost:5288/api/users/workload').flush([]);
  });

  it('CycleService: preserves false isActive and omits null isActive in paged query', () => {
    cycleService.getCyclesPaged({ page: 1, pageSize: 20, isActive: false, search: 'Marlin' }).subscribe();
    const reqFalse = httpMock.expectOne(
      'http://localhost:5288/api/cycles?paged=true&page=1&pageSize=20&search=Marlin&isActive=false'
    );
    reqFalse.flush({ items: [], totalCount: 0, page: 1, pageSize: 20 });

    cycleService.getCyclesPaged({ page: 1, pageSize: 20, isActive: null }).subscribe();
    const reqAll = httpMock.expectOne('http://localhost:5288/api/cycles?paged=true&page=1&pageSize=20');
    reqAll.flush({ items: [], totalCount: 0, page: 1, pageSize: 20 });
  });

  it('UserService: resendActivation does not invalidate users/workload caches', () => {
    userService.getUsers().subscribe();
    httpMock.expectOne('http://localhost:5288/api/users').flush([]);
    userService.getWorkload().subscribe();
    httpMock.expectOne('http://localhost:5288/api/users/workload').flush([]);

    userService.resendActivation('u-1').subscribe();
    httpMock.expectOne('http://localhost:5288/api/users/u-1/resend-activation').flush({ message: 'Sent' });

    // Cached reads still hit memory (0 HTTP)
    userService.getUsers().subscribe();
    userService.getWorkload().subscribe();
    httpMock.expectNone('http://localhost:5288/api/users');
    httpMock.expectNone('http://localhost:5288/api/users/workload');
  });

  it('ServiceDashboardComponent: issues exactly 2 initial GETs, validates 90/91 custom days, and fetches summary only on preset change', () => {
    const fixture = TestBed.createComponent(ServiceDashboardComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    const summaryReq = httpMock.expectOne('http://localhost:5288/api/dashboard/summary?preset=7d');
    const ticketsReq = httpMock.expectOne('http://localhost:5288/api/dashboard/tickets');
    summaryReq.flush({
      role: 'Admin',
      totalTickets: 150,
      newTickets: 20,
      assignedTickets: 20,
      inProgressTickets: 20,
      completedTickets: 40,
      cancelledTickets: 10,
      totalCustomers: 25,
      totalCycles: 50,
      pendingTickets: 0,
      openQueueTickets: 100,
      otherOpenTickets: 40,
      unexpectedStatusTickets: 0,
      period: { preset: '7d', from: '2026-12-10', to: '2026-12-16', timeZone: 'Asia/Kolkata', days: 7 },
      activity: [],
      intakeQueue: [],
    });
    ticketsReq.flush([]);

    expect(comp.openQueueCount()).toBe(100);

    // Preset change calls summary only
    comp.selectPreset('today');
    httpMock.expectOne('http://localhost:5288/api/dashboard/summary?preset=today').flush({
      role: 'Admin',
      totalTickets: 150,
      newTickets: 20,
      assignedTickets: 20,
      inProgressTickets: 20,
      completedTickets: 40,
      cancelledTickets: 10,
      totalCustomers: 25,
      totalCycles: 50,
      pendingTickets: 0,
      openQueueTickets: 100,
      activity: [],
      intakeQueue: [],
    });
    httpMock.expectNone('http://localhost:5288/api/dashboard/tickets');

    // 91 inclusive days rejected client-side without HTTP
    comp.selectPreset('custom');
    comp.customFrom.set('2026-01-01');
    comp.customTo.set('2026-04-01');
    comp.applyCustomRange();
    expect(comp.rangeError()).toContain('90 inclusive days');

    // 90 inclusive days accepted
    comp.customFrom.set('2026-01-01');
    comp.customTo.set('2026-03-31');
    comp.applyCustomRange();
    httpMock.expectOne('http://localhost:5288/api/dashboard/summary?preset=custom&from=2026-01-01&to=2026-03-31').flush({
      role: 'Admin',
      totalTickets: 150,
      newTickets: 20,
      assignedTickets: 20,
      inProgressTickets: 20,
      completedTickets: 40,
      cancelledTickets: 10,
      totalCustomers: 25,
      totalCycles: 50,
      pendingTickets: 0,
      openQueueTickets: 100,
      activity: [],
      intakeQueue: [],
    });
  });
});
