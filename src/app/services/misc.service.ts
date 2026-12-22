import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, forkJoin, of, tap, catchError } from 'rxjs';
import { AppConfigService } from '../app.config.service';
import { AppNotificationService } from '../common/services/notification.service';
import { SessionCacheService } from './session-cache.service';
import {
  MiscRole,
  MiscUser,
  MiscStatus,
  MiscPriority,
  MiscGroup,
  MiscCustomer,
  MiscLookupItem,
  CustomerCycleLookup
} from '../models/api.models';

export interface MiscLookups {
  roles: MiscRole[];
  users: MiscUser[];
  statuses: MiscStatus[];
  priorities: MiscPriority[];
  groups: MiscGroup[];
  customers: MiscCustomer[];
}

@Injectable({
  providedIn: 'root'
})
export class MiscService {
  private http = inject(HttpClient);
  private configService = inject(AppConfigService);
  private notificationService = inject(AppNotificationService);
  private sessionCache = inject(SessionCacheService);

  // Reactive state signals
  roles = signal<MiscRole[]>([]);
  users = signal<MiscUser[]>([]);
  statuses = signal<MiscStatus[]>([]);
  priorities = signal<MiscPriority[]>([]);
  groups = signal<MiscGroup[]>([]);
  customers = signal<MiscCustomer[]>([]);
  isLoading = signal<boolean>(false);

  private get baseUrl(): string {
    return this.configService.apiUrl;
  }

  /**
   * GET /api/misc/roles (session-cached, in-flight deduplicated)
   */
  getRoles(forceRefresh = false): Observable<MiscRole[]> {
    if (forceRefresh) {
      this.sessionCache.invalidatePrefix('misc:roles');
    }
    return this.sessionCache.getOrFetch('misc:roles', 'all', () =>
      this.http.get<MiscRole[]>(`${this.baseUrl}api/misc/roles`).pipe(
        tap((data) => this.roles.set(data || [])),
        catchError((err) => {
          this.notificationService.handleApiError('load user roles', err, 'Unable to load user roles. Please try again.');
          throw err;
        })
      )
    );
  }

  /**
   * GET /api/misc/users (session-cached, invalidated on user mutations)
   */
  getUsers(forceRefresh = false): Observable<MiscUser[]> {
    if (forceRefresh) {
      this.sessionCache.invalidatePrefix('misc:users');
    }
    return this.sessionCache.getOrFetch('misc:users', 'all', () =>
      this.http.get<MiscUser[]>(`${this.baseUrl}api/misc/users`).pipe(
        tap((data) => this.users.set(data || [])),
        catchError((err) => {
          this.notificationService.handleApiError('load system users', err, 'Unable to load users list. Please try again.');
          throw err;
        })
      )
    );
  }

  /**
   * GET /api/misc/statuses (session-cached, in-flight deduplicated)
   */
  getStatuses(forceRefresh = false): Observable<MiscStatus[]> {
    if (forceRefresh) {
      this.sessionCache.invalidatePrefix('misc:statuses');
    }
    return this.sessionCache.getOrFetch('misc:statuses', 'all', () =>
      this.http.get<MiscStatus[]>(`${this.baseUrl}api/misc/statuses`).pipe(
        tap((data) => this.statuses.set(data || [])),
        catchError((err) => {
          this.notificationService.handleApiError('load ticket statuses', err, 'Unable to load service status options.');
          throw err;
        })
      )
    );
  }

  /**
   * GET /api/misc/priorities (session-cached, in-flight deduplicated)
   */
  getPriorities(forceRefresh = false): Observable<MiscPriority[]> {
    if (forceRefresh) {
      this.sessionCache.invalidatePrefix('misc:priorities');
    }
    return this.sessionCache.getOrFetch('misc:priorities', 'all', () =>
      this.http.get<MiscPriority[]>(`${this.baseUrl}api/misc/priorities`).pipe(
        tap((data) => this.priorities.set(data || [])),
        catchError((err) => {
          this.notificationService.handleApiError('load priority options', err, 'Unable to load ticket priority options.');
          throw err;
        })
      )
    );
  }

  /**
   * GET /api/misc/groups (session-cached, in-flight deduplicated)
   */
  getGroups(forceRefresh = false): Observable<MiscGroup[]> {
    if (forceRefresh) {
      this.sessionCache.invalidatePrefix('misc:groups');
    }
    return this.sessionCache.getOrFetch('misc:groups', 'all', () =>
      this.http.get<MiscGroup[]>(`${this.baseUrl}api/misc/groups`).pipe(
        tap((data) => this.groups.set(data || [])),
        catchError((err) => {
          this.notificationService.handleApiError('load user groups', err, 'Unable to load user groups.');
          throw err;
        })
      )
    );
  }

  /**
   * Bounded typeahead lookup: GET /api/misc/customers?search=...&limit=50
   */
  searchCustomers(search = '', limit = 50): Observable<MiscCustomer[]> {
    const normalizedSearch = search.trim();
    const boundedLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
    const cacheKey = `${normalizedSearch.toLowerCase()}::${boundedLimit}`;

    return this.sessionCache.getOrFetch(
      'misc:customersSearch',
      cacheKey,
      () => {
        const params = new HttpParams()
          .set('search', normalizedSearch)
          .set('limit', String(boundedLimit));
        return this.http.get<MiscCustomer[]>(`${this.baseUrl}api/misc/customers`, { params }).pipe(
          tap((data) => this.customers.set(data || []))
        );
      },
      { maxEntries: 25 }
    );
  }

  /**
   * Legacy unbounded lookup preserved for backward compatibility only.
   * Migrated pages must use searchCustomers() or CustomerService.getCustomers().
   */
  getCustomers(): Observable<MiscCustomer[]> {
    return this.http.get<MiscCustomer[]>(`${this.baseUrl}api/misc/customers`).pipe(
      tap((data) => this.customers.set(data || [])),
      catchError((err) => {
        this.notificationService.handleApiError('load customer lookups', err, 'Unable to load customer lookups.');
        return of(this.customers());
      })
    );
  }

  /**
   * GET /api/misc/customers/{customerId}/cycles (cached per customerId)
   */
  getCustomerCycles(customerId: string, forceRefresh = false): Observable<CustomerCycleLookup[]> {
    if (!customerId || !customerId.trim()) {
      return of([]);
    }
    const id = customerId.trim();
    if (forceRefresh) {
      this.sessionCache.invalidatePrefix(`misc:customerCycles::${id}`);
    }
    return this.sessionCache.getOrFetch('misc:customerCycles', id, () =>
      this.http.get<CustomerCycleLookup[]>(`${this.baseUrl}api/misc/customers/${id}/cycles`)
    );
  }

  invalidateUsers(): void {
    this.sessionCache.invalidatePrefix('misc:users');
  }

  invalidateCustomers(): void {
    this.sessionCache.invalidatePrefix('misc:customersSearch');
  }

  invalidateCustomerCycles(customerId?: string): void {
    if (customerId) {
      this.sessionCache.invalidatePrefix(`misc:customerCycles::${customerId}`);
    } else {
      this.sessionCache.invalidatePrefix('misc:customerCycles');
    }
  }

  clearAllCaches(): void {
    this.sessionCache.clearAll();
    this.roles.set([]);
    this.users.set([]);
    this.statuses.set([]);
    this.priorities.set([]);
    this.groups.set([]);
    this.customers.set([]);
  }

  getParts(): Observable<MiscLookupItem[]> {
    return this.sessionCache.getOrFetch('misc:parts', 'all', () =>
      this.http.get<MiscLookupItem[]>(`${this.configService.apiUrl}api/misc/parts`)
    );
  }

  getServices(): Observable<MiscLookupItem[]> {
    return this.sessionCache.getOrFetch('misc:services', 'all', () =>
      this.http.get<MiscLookupItem[]>(`${this.configService.apiUrl}api/misc/services`)
    );
  }

  invalidateParts(): void {
    this.sessionCache.invalidatePrefix('misc:parts');
  }

  invalidateServices(): void {
    this.sessionCache.invalidatePrefix('misc:services');
  }

  /**
   * Legacy aggregated loader preserved for backward compatibility.
   */
  loadAllLookups(): Observable<MiscLookups> {
    this.isLoading.set(true);
    return forkJoin({
      roles: this.getRoles(),
      users: this.getUsers(),
      statuses: this.getStatuses(),
      priorities: this.getPriorities(),
      groups: this.getGroups(),
      customers: this.searchCustomers('', 50)
    }).pipe(
      tap({
        next: () => this.isLoading.set(false),
        error: () => this.isLoading.set(false)
      })
    );
  }
}
