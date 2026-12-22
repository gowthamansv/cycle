import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AppConfigService } from '../app.config.service';
import { SessionCacheService } from './session-cache.service';

@Injectable({
  providedIn: 'root',
})
export class ClientPortalService {
  private http = inject(HttpClient);
  private configService = inject(AppConfigService);
  private sessionCache = inject(SessionCacheService);

  private readonly _token = signal<string | null>(null);
  private readonly _customerName = signal<string | null>(null);
  private readonly _customerId = signal<string | null>(null);

  readonly token = this._token.asReadonly();
  readonly customerName = this._customerName.asReadonly();
  readonly customerId = this._customerId.asReadonly();
  readonly isAuthenticated = computed(() => Boolean(this._token()));

  private get apiUrl(): string {
    return this.configService.apiUrl;
  }

  requestOtp(phone: string, channel: 'SMS' | 'WhatsApp' = 'SMS'): Observable<{ message: string; channel?: string; expiresInSeconds: number; resendCooldownSeconds: number }> {
    return this.http.post<{ message: string; channel?: string; expiresInSeconds: number; resendCooldownSeconds: number }>(
      `${this.apiUrl}api/client/auth/request-otp`,
      { phone, channel }
    );
  }

  verifyOtp(phone: string, otp: string): Observable<{ accessToken: string; customerId: string; customerName: string }> {
    return this.http
      .post<{ accessToken: string; customerId: string; customerName: string }>(
        `${this.apiUrl}api/client/auth/verify-otp`,
        { phone, otp }
      )
      .pipe(
        tap((res) => {
          this.sessionCache.clearAll();
          this._token.set(res.accessToken);
          this._customerId.set(res.customerId);
          this._customerName.set(res.customerName);
        })
      );
  }

  logout(): Observable<unknown> {
    return this.http.post(`${this.apiUrl}api/client/auth/logout`, {}).pipe(
      tap(() => this.clearSession())
    );
  }

  clearSession(): void {
    this._token.set(null);
    this._customerId.set(null);
    this._customerName.set(null);
    this.sessionCache.clearAll();
  }

  getDashboard(): Observable<any> {
    return this.sessionCache.getOrFetch('client:dashboard', 'summary', () =>
      this.http.get(`${this.apiUrl}api/client/dashboard`)
    );
  }

  getProfile(): Observable<any> {
    return this.sessionCache.getOrFetch('client:profile', 'me', () =>
      this.http.get(`${this.apiUrl}api/client/profile`)
    );
  }

  getBicycles(): Observable<{ items: any[] }> {
    return this.sessionCache.getOrFetch('client:bicycles', 'list', () =>
      this.http.get<{ items: any[] }>(`${this.apiUrl}api/client/bicycles`)
    );
  }

  getServices(): Observable<{ items: any[] }> {
    return this.sessionCache.getOrFetch('client:services', 'list', () =>
      this.http.get<{ items: any[] }>(`${this.apiUrl}api/client/services`)
    );
  }

  getServiceHistory(): Observable<{ items: any[] }> {
    return this.sessionCache.getOrFetch('client:history', 'list', () =>
      this.http.get<{ items: any[] }>(`${this.apiUrl}api/client/service-history`)
    );
  }

  getInvoices(): Observable<{ items: any[] }> {
    return this.sessionCache.getOrFetch('client:invoices', 'list', () =>
      this.http.get<{ items: any[] }>(`${this.apiUrl}api/client/invoices`)
    );
  }

  downloadInvoicePdf(id: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}api/client/invoices/${id}/pdf`, { responseType: 'blob' });
  }

  getPayments(): Observable<{ payments: any[]; advances: any[] }> {
    return this.sessionCache.getOrFetch('client:payments', 'list', () =>
      this.http.get<{ payments: any[]; advances: any[] }>(`${this.apiUrl}api/client/payments`)
    );
  }

  getAppointments(): Observable<{ items: any[]; serviceCenters: any[] }> {
    return this.sessionCache.getOrFetch('client:appointments', 'list', () =>
      this.http.get<{ items: any[]; serviceCenters: any[] }>(`${this.apiUrl}api/client/appointments`)
    );
  }

  createAppointment(payload: {
    serviceCenterId?: string;
    cycleId: string;
    appointmentDate: string;
    appointmentTime: string;
    serviceDetails: string;
    notes?: string | null;
    idempotencyKey?: string;
  }): Observable<any> {
    return this.http.post(`${this.apiUrl}api/client/appointments`, payload).pipe(
      tap(() => {
        this.sessionCache.invalidatePrefix('client:appointments');
        this.sessionCache.invalidatePrefix('client:dashboard');
      })
    );
  }

  submitFeedback(payload: {
    ticketId: string;
    overallRating: number;
    technicianRating?: number;
    comments?: string | null;
  }): Observable<any> {
    return this.http.post(`${this.apiUrl}api/client/feedback`, payload).pipe(
      tap(() => this.sessionCache.invalidatePrefix('client:history'))
    );
  }

  getNotifications(): Observable<{ notifications: any[]; reminders: any[] }> {
    return this.sessionCache.getOrFetch('client:notifications', 'list', () =>
      this.http.get<{ notifications: any[]; reminders: any[] }>(`${this.apiUrl}api/client/notifications`)
    );
  }
}
