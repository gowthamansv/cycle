import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, ActivatedRoute } from '@angular/router';
import { MessageService } from 'primeng/api';
import { AuthService } from '../common/services/auth.service';
import { PosthogService } from './posthog.service';
import { authInterceptor } from '../common/interceptors/auth.interceptor';
import { AppConfigService } from '../app.config.service';
import { UserService } from './user.service';
import { CustomerService } from './customer.service';
import { CycleService } from './cycle.service';
import { ALLOWED_TICKET_TRANSITIONS, TicketService } from './ticket.service';
import { ServiceHistoryService } from './service-history.service';
import { DashboardService } from './dashboard.service';
import { ActivateAccountComponent } from '../pages/auth/activate-account.component';

describe('Phase 04 Angular Backend Contract Integration', () => {
  let httpMock: HttpTestingController;

  const mockConfig = {
    apiUrl: 'http://localhost:5277/',
    AuthUrl: 'http://localhost:5277',
  };

  const mockPosthog = {
    capture: vi.fn(),
    identify: vi.fn(),
    identifyUser: vi.fn(),
    setAnonymousContext: vi.fn(),
    registerSuperProperties: vi.fn(),
    reset: vi.fn(),
    resetIdentity: vi.fn(),
    markPostLoginPending: vi.fn(),
    sanitizePath: vi.fn((p: string) => p),
    resolveApplicationSection: vi.fn(() => 'Auth'),
    generateInteractionId: vi.fn(() => 'int-1'),
    inspectPayloadFields: vi.fn(() => ({})),
    categorizeApiError: vi.fn(() => 'client_error'),
    sanitizeErrorMessage: vi.fn((m: string) => m),
    trackApiRequest: vi.fn(),
    trackApiResponse: vi.fn(),
    trackApiError: vi.fn(),
    trackAuthentication: vi.fn(),
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        MessageService,
        { provide: AppConfigService, useValue: mockConfig },
        { provide: PosthogService, useValue: mockPosthog },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('04.1: AuthService defaults userRole to null and integrates activate + resend-activation', () => {
    const auth = TestBed.inject(AuthService);
    expect(auth.userRole()).toBeNull();
    expect(auth.isAdmin()).toBe(false);

    auth.activateAccount('tok-123', 'StrongPass123!').subscribe((res) => {
      expect(res.message).toBe('Activated');
    });
    const actReq = httpMock.expectOne('http://localhost:5277/api/auth/activate');
    expect(actReq.request.method).toBe('POST');
    expect(actReq.request.headers.has('Authorization')).toBe(false);
    expect(actReq.request.body).toEqual({ token: 'tok-123', newPassword: 'StrongPass123!' });
    actReq.flush({ message: 'Activated' });

    auth.resendActivation('user@example.com').subscribe((res) => {
      expect(res.message).toContain('If an eligible pending account');
    });
    const resendReq = httpMock.expectOne('http://localhost:5277/api/auth/resend-activation');
    expect(resendReq.request.method).toBe('POST');
    expect(resendReq.request.headers.has('Authorization')).toBe(false);
    expect(resendReq.request.body).toEqual({ email: 'user@example.com' });
    resendReq.flush({ message: 'If an eligible pending account exists for that email, a new activation link has been sent.' });
  });

  it('04.1: authInterceptor handles 401 session expiry without logging out on 403', () => {
    TestBed.resetTestingModule();
    const mockAuth = {
      token: () => 'jwt-token-xyz',
      isAuthenticated: () => true,
      handleSessionExpired: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: mockAuth },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    const http = TestBed.inject(HttpClient);

    http.get('http://localhost:5277/api/misc/statuses').subscribe({ error: () => {} });
    const req403 = httpMock.expectOne('http://localhost:5277/api/misc/statuses');
    expect(req403.request.headers.get('Authorization')).toBe('Bearer jwt-token-xyz');
    req403.flush({ message: 'Forbidden' }, { status: 403, statusText: 'Forbidden' });
    expect(mockAuth.handleSessionExpired).not.toHaveBeenCalled();

    http.get('http://localhost:5277/api/misc/statuses').subscribe({ error: () => {} });
    const req401 = httpMock.expectOne('http://localhost:5277/api/misc/statuses');
    req401.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    expect(mockAuth.handleSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('04.1: ActivateAccountComponent extracts query token and submits activation', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [ActivateAccountComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        MessageService,
        { provide: AppConfigService, useValue: mockConfig },
        { provide: PosthogService, useValue: mockPosthog },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: new Map([['token', 'raw-token-abc']]),
              paramMap: new Map(),
            },
          },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ActivateAccountComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    expect(comp.hasValidToken()).toBe(true);
    comp.activateForm.setValue({ newPassword: 'ValidPass123!', confirmPassword: 'ValidPass123!' });
    comp.onSubmit();

    const req = httpMock.expectOne('http://localhost:5277/api/auth/activate');
    expect(req.request.body).toEqual({ token: 'raw-token-abc', newPassword: 'ValidPass123!' });
    req.flush({ message: 'Account activated successfully.' });
    expect(comp.successMessage()).toBe('Account activated successfully.');
    fixture.destroy();
  });

  it('04.2: UserService, CustomerService, and CycleService match canonical CRUD & resend contracts', () => {
    const userService = TestBed.inject(UserService);
    const customerService = TestBed.inject(CustomerService);
    const cycleService = TestBed.inject(CycleService);

    userService.resendActivation('u-1').subscribe((res) => {
      expect(res.activationEmailSent).toBe(true);
    });
    const uReq = httpMock.expectOne('http://localhost:5277/api/users/u-1/resend-activation');
    expect(uReq.request.method).toBe('POST');
    uReq.flush({ userId: 'u-1', activationEmailSent: true, message: 'Sent' });

    expect(customerService.isGetAvailable).toBe(true);
    customerService.getCustomers({ page: 2, pageSize: 10, search: 'Alice' }).subscribe((res) => {
      expect(res.totalCount).toBe(1);
    });
    const cListReq = httpMock.expectOne('http://localhost:5277/api/customers?page=2&pageSize=10&search=Alice');
    expect(cListReq.request.method).toBe('GET');
    cListReq.flush({ items: [], page: 2, pageSize: 10, totalCount: 1 });

    customerService.deleteCustomer('c-1').subscribe();
    const cDelReq = httpMock.expectOne('http://localhost:5277/api/customers/c-1');
    expect(cDelReq.request.method).toBe('DELETE');
    cDelReq.flush(null, { status: 204, statusText: 'No Content' });

    cycleService.updateCycle('cy-1', { brand: 'Trek', model: 'FX 2', serialNumber: 'SN-1' }).subscribe();
    const cyPutReq = httpMock.expectOne('http://localhost:5277/api/cycles/cy-1');
    expect(cyPutReq.request.method).toBe('PUT');
    cyPutReq.flush({ id: 'cy-1', customerId: 'c-1', brand: 'Trek', model: 'FX 2', serialNumber: 'SN-1', isActive: true, createdAt: '2026-12-14T00:00:00Z' });
  });

  it('04.3: TicketService enforces transition matrix, completeTicket, and cancelTicket', () => {
    expect(ALLOWED_TICKET_TRANSITIONS['New']).toEqual(['Assigned']);
    expect(ALLOWED_TICKET_TRANSITIONS['Ready for Collection']).toEqual(['Quality Check']);
    expect(ALLOWED_TICKET_TRANSITIONS['Completed']).toEqual([]);
    expect(ALLOWED_TICKET_TRANSITIONS['Cancelled']).toEqual([]);

    const ticketService = TestBed.inject(TicketService);
    ticketService.tickets.set([
      {
        id: 't-1',
        customerId: 'c-1',
        cycleId: 'cy-1',
        customerName: 'Alice',
        cycleModel: 'FX 2',
        statusId: 's-ready',
        status: 'Ready for Collection',
        priorityId: 'p-1',
        priority: 'Normal',
        contactPhone: '+919876543210',
        createdAt: '2026-12-14T00:00:00Z',
      },
    ]);

    ticketService.completeTicket('t-1', { finalAmount: 0, diagnosis: 'Ok' }).subscribe((res) => {
      expect(res.isLocked).toBe(true);
    });
    const cmpReq = httpMock.expectOne('http://localhost:5277/api/tickets/t-1/complete');
    expect(cmpReq.request.method).toBe('POST');
    expect(cmpReq.request.body).toEqual({ finalAmount: 0, diagnosis: 'Ok' });
    cmpReq.flush({
      ticketId: 't-1',
      statusId: 's-done',
      status: 'Completed',
      finalAmount: 0,
      completedAt: '2026-12-14T10:00:00Z',
      completedBy: 'u-1',
      isLocked: true,
      serviceHistoryId: 'sh-1',
    });
    expect(ticketService.tickets()[0].isLocked).toBe(true);
    expect(ticketService.tickets()[0].status).toBe('Completed');

    ticketService.cancelTicket('t-2', 'Customer cancelled').subscribe();
    const canReq = httpMock.expectOne('http://localhost:5277/api/tickets/t-2/cancel');
    expect(canReq.request.method).toBe('POST');
    expect(canReq.request.body).toEqual({ cancellationReason: 'Customer cancelled' });
    canReq.flush({
      id: 't-2',
      statusId: 's-can',
      status: 'Cancelled',
      cancelledAt: '2026-12-14T10:00:00Z',
      cancellationReason: 'Customer cancelled',
    });
  });

  it('04.4: ServiceHistoryService and DashboardService integrate canonical snapshot & dashboard APIs', () => {
    const shService = TestBed.inject(ServiceHistoryService);
    const dashService = TestBed.inject(DashboardService);

    shService.getCycleServiceHistory('cy-1', 1, 20).subscribe((res) => {
      expect(res.items[0].cycleBrand).toBeNull();
      expect(res.items[0].customerPhone).toBeNull();
    });
    const shReq = httpMock.expectOne('http://localhost:5277/api/cycles/cy-1/service-history?page=1&pageSize=20');
    expect(shReq.request.method).toBe('GET');
    shReq.flush({
      items: [
        {
          id: 'sh-1',
          ticketId: 't-1',
          cycleId: 'cy-1',
          customerId: 'c-1',
          completedBy: 'u-1',
          statusId: 's-done',
          status: 'Completed',
          finalAmount: 450,
          serviceDescription: 'Tune-up',
          serviceDate: '2026-12-14T10:00:00Z',
          customerName: 'Alice',
          customerPhone: null,
          cycleBrand: null,
          cycleModel: 'Legacy',
          cycleSerialNumber: null,
          completedByName: 'Tech One',
          createdAt: '2026-12-14T10:00:00Z',
        },
      ],
      page: 1,
      pageSize: 20,
      totalCount: 1,
    });

    dashService.getSummary().subscribe((res) => {
      expect(res.role).toBe('Admin');
    });
    const dsReq = httpMock.expectOne('http://localhost:5277/api/dashboard/summary');
    expect(dsReq.request.method).toBe('GET');
    dsReq.flush({
      role: 'Admin',
      totalTickets: 2,
      newTickets: 0,
      assignedTickets: 1,
      inProgressTickets: 0,
      completedTickets: 1,
      cancelledTickets: 0,
      totalCustomers: 1,
      totalCycles: 1,
      pendingTickets: 0,
    });
  });
});
