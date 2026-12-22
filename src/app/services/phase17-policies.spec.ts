import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { routes } from '../app.routes';
import { billingGuard } from '../common/guards/billing.guard';
import { workshopManagerGuard } from '../common/guards/workshop-manager.guard';
import { adminGuard } from '../common/guards/admin.guard';
import { ClientPortalService } from './client-portal.service';
import { AppConfigService } from '../app.config.service';
import { SessionCacheService } from './session-cache.service';

describe('Phase 17 Route Guards & Dual-Channel OTP Client', () => {
  const mockConfig = { apiUrl: 'http://localhost:5277/' };

  it('configures billingGuard on /billing, workshopManagerGuard on /dashboard, and keeps adminGuard on /accounts', () => {
    const shell = routes.find((r) => r.path === '');
    const billingRoute = shell?.children?.find((r) => r.path === 'billing');
    const dashboardRoute = shell?.children?.find((r) => r.path === 'dashboard');
    const accountsRoute = shell?.children?.find((r) => r.path === 'accounts');

    expect(billingRoute?.canActivate).toContain(billingGuard);
    expect(dashboardRoute?.canActivate).toContain(workshopManagerGuard);
    expect(accountsRoute?.canActivate).toContain(adminGuard);
  });

  it('sends selected channel (SMS or WhatsApp) in requestOtp payload', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ClientPortalService,
        SessionCacheService,
        { provide: AppConfigService, useValue: mockConfig },
      ],
    });
    const portal = TestBed.inject(ClientPortalService);
    const httpMock = TestBed.inject(HttpTestingController);

    portal.requestOtp('9876543210', 'WhatsApp').subscribe((res) => {
      expect(res.channel).toBe('WhatsApp');
    });
    const req = httpMock.expectOne('http://localhost:5277/api/client/auth/request-otp');
    expect(req.request.body).toEqual({ phone: '9876543210', channel: 'WhatsApp' });
    req.flush({ message: 'OTP queued', channel: 'WhatsApp', expiresInSeconds: 300, resendCooldownSeconds: 60 });
    httpMock.verify();
  });
});
