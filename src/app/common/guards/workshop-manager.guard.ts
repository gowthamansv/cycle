import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const workshopManagerGuard: CanActivateFn = (
  _route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot
) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.canAccessWorkshopOperations()) {
    return true;
  }

  if (authService.isAuthenticated()) {
    return router.createUrlTree(['/services']);
  }

  const targetUrl = state.url;
  return router.createUrlTree(['/admin/login'], {
    queryParams: targetUrl && targetUrl !== '/' ? { returnUrl: targetUrl } : undefined,
  });
};
