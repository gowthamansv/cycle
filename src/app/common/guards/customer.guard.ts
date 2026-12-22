import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ClientPortalService } from '../../services/client-portal.service';

export const customerGuard: CanActivateFn = () => {
  const clientPortal = inject(ClientPortalService);
  const router = inject(Router);

  if (clientPortal.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree(['/portal/login']);
};
