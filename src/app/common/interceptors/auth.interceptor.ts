import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ClientPortalService } from '../../services/client-portal.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const clientPortal = inject(ClientPortalService);
  const router = inject(Router);

  const isClientEndpoint = req.url.includes('/api/client/');
  const isClientPublicAuth =
    req.url.includes('/api/client/auth/request-otp') ||
    req.url.includes('/api/client/auth/verify-otp');

  // Strict token isolation: customer endpoints only receive customer token; staff endpoints only receive staff token
  const token = isClientEndpoint ? clientPortal.token() : authService.token();
  let headers = req.headers;

  const isPublicAuthEndpoint =
    isClientPublicAuth ||
    req.url.includes('/auth/login') ||
    req.url.includes('/api/auth/login') ||
    req.url.includes('/api/auth/forgot-password') ||
    req.url.includes('/api/auth/reset-password') ||
    req.url.includes('/api/auth/activate') ||
    req.url.includes('/api/auth/resend-activation');

  // If token is present and request is not a public auth endpoint
  if (token && !isPublicAuthEndpoint && !headers.has('Authorization')) {
    let cleanToken = token;
    try {
      cleanToken = token.startsWith('"') ? JSON.parse(token) : token;
    } catch {
      cleanToken = token;
    }

    headers = headers.set('Authorization', `Bearer ${cleanToken}`);
  }

  const clonedReq = req.clone({ headers });

  return next(clonedReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        // Detect 401 Unauthorized
        // Identify auth endpoints and public auth routes to avoid intercepting legitimate auth failures
        const isAuthEndpoint = isPublicAuthEndpoint;

        const currentRoute = router.url || '';
        const isLoginRoute =
          currentRoute.includes('/admin/login') ||
          currentRoute.includes('/login') ||
          currentRoute.includes('/auth/login') ||
          currentRoute.includes('/forgot-password') ||
          currentRoute.includes('/resetpassword') ||
          currentRoute.includes('/activate');

        // Only trigger session expiration if this is an authenticated call (or user was logged in)
        // and is not a login attempt
        if (!isAuthEndpoint && !isLoginRoute && (authService.isAuthenticated() || !!token)) {
          authService.handleSessionExpired();
        }
      }
      return throwError(() => error);
    })
  );
};
