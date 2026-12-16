import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AppConfigService } from '../app.config.service';
import { SessionCacheService } from './session-cache.service';
import {
  AdminResendActivationResponse,
  CreateUserRequest,
  CreateUserResponse,
  UpdateUserRequest,
  UpdateUserResponse,
  UserResponse,
  UserWorkloadDto
} from '../models/api.models';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private http = inject(HttpClient);
  private configService = inject(AppConfigService);
  private sessionCache = inject(SessionCacheService);

  users = signal<UserResponse[]>([]);
  isLoading = signal<boolean>(false);

  private get baseUrl(): string {
    return this.configService.apiUrl;
  }

  /**
   * GET /api/users (optionally session-cached)
   */
  getUsers(forceRefresh = false): Observable<UserResponse[]> {
    if (forceRefresh) {
      this.sessionCache.invalidatePrefix('users:directory');
    }
    this.isLoading.set(true);
    return this.sessionCache.getOrFetch('users:directory', 'all', () =>
      this.http.get<UserResponse[]>(`${this.baseUrl}api/users`)
    ).pipe(
      tap({
        next: (data) => {
          this.users.set(data || []);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
        }
      })
    );
  }

  /**
   * GET /api/users/workload (Admin-only grouped active/completed job counts)
   */
  getWorkload(forceRefresh = false): Observable<UserWorkloadDto[]> {
    if (forceRefresh) {
      this.sessionCache.invalidatePrefix('users:workload');
    }
    return this.sessionCache.getOrFetch('users:workload', 'all', () =>
      this.http.get<UserWorkloadDto[]>(`${this.baseUrl}api/users/workload`)
    );
  }

  /**
   * POST /api/users
   */
  createUser(req: CreateUserRequest): Observable<CreateUserResponse> {
    return this.http.post<CreateUserResponse>(`${this.baseUrl}api/users`, req).pipe(
      tap(() => this.invalidateUserCaches())
    );
  }

  /**
   * PUT /api/users/{id}
   */
  updateUser(id: string, req: UpdateUserRequest): Observable<UpdateUserResponse> {
    return this.http.put<UpdateUserResponse>(`${this.baseUrl}api/users/${id}`, req).pipe(
      tap(() => this.invalidateUserCaches())
    );
  }

  /**
   * DELETE /api/users/{id}
   */
  deleteUser(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}api/users/${id}`).pipe(
      tap(() => {
        this.users.update((current) => current.filter((u) => u.id !== id));
        this.invalidateUserCaches();
      })
    );
  }

  /**
   * POST /api/users/{id}/resend-activation
   * Admin-only resend activation email for a pending account; does not invalidate directory caches.
   */
  resendActivation(id: string): Observable<AdminResendActivationResponse> {
    return this.http.post<AdminResendActivationResponse>(`${this.baseUrl}api/users/${id}/resend-activation`, {});
  }

  invalidateUserCaches(): void {
    this.sessionCache.invalidatePrefix('users:directory');
    this.sessionCache.invalidatePrefix('users:workload');
    this.sessionCache.invalidatePrefix('misc:users');
  }
}
