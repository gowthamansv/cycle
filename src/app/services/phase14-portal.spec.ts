import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { AppConfigService } from '../app.config.service';
import { ClientPortalService } from './client-portal.service';
import { SessionCacheService } from './session-cache.service';
import { customerGuard } from '../common/guards/customer.guard';
import { PortalLoginComponent } from '../pages/portal/portal-login.component';

describe('Phase 14 Customer Portal', () => {
  let httpMock: HttpTestingController;
  let clientPortal: ClientPortalService;
  let sessionCache: SessionCacheService;

  const mockConfig = { apiUrl: 'http://localhost:5277/' };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AppConfigService, useValue: mockConfig },
        { provide: Router, useValue: { createUrlTree: (cmds: string[]) => cmds.join('/'), navigateByUrl: () => Promise.resolve(true) } },
      ],
    });

    httpMock = TestBed.inject(HttpTestingController);
    clientPortal = TestBed.inject(ClientPortalService);
    sessionCache = TestBed.inject(SessionCacheService);
    sessionCache.clearAll();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('customerGuard redirects unauthenticated visitors to /portal/login and allows verified customers', () => {
    const res1 = TestBed.runInInjectionContext(() => customerGuard({} as any, {} as any));
    expect(res1).toBe('/portal/login');

    clientPortal.verifyOtp('+919876543210', '123456').subscribe();
    httpMock.expectOne('http://localhost:5277/api/client/auth/verify-otp').flush({
      accessToken: 'cust-jwt',
      customerId: 'c1',
      customerName: 'Aarav',
    });

    const res2 = TestBed.runInInjectionContext(() => customerGuard({} as any, {} as any));
    expect(res2).toBe(true);
  });

  it('clears customer token and cache on logout', () => {
    clientPortal.verifyOtp('+919876543210', '123456').subscribe();
    httpMock.expectOne('http://localhost:5277/api/client/auth/verify-otp').flush({
      accessToken: 'cust-jwt',
      customerId: 'c1',
      customerName: 'Aarav',
    });
    expect(clientPortal.isAuthenticated()).toBe(true);

    clientPortal.logout().subscribe();
    httpMock.expectOne('http://localhost:5277/api/client/auth/logout').flush({ loggedOut: true });
    expect(clientPortal.isAuthenticated()).toBe(false);
    expect(clientPortal.token()).toBeNull();
  });

  it('PortalLoginComponent shows safe error when OTP provider is unavailable', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [PortalLoginComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AppConfigService, useValue: mockConfig },
      ],
    });

    const localHttp = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(PortalLoginComponent);
    fixture.componentInstance.phone = '+919876543210';
    fixture.detectChanges();

    fixture.componentInstance.requestOtp();
    localHttp.expectOne('http://localhost:5277/api/client/auth/request-otp').flush(
      { detail: 'OTP delivery service is not configured.' },
      { status: 503, statusText: 'Service Unavailable' }
    );
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('OTP delivery service is not configured.');
    localHttp.verify();
  });
});
