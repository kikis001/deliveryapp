import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { RolUsuario } from './auth.types';
import { TokenStorageService } from './token-storage.service';

export const roleGuard: CanActivateFn = (route) => {
  const tokenStorage = inject(TokenStorageService);
  const router = inject(Router);
  const sesion = tokenStorage.obtenerSesion();
  const roles = route.data['roles'] as RolUsuario[] | undefined;

  if (!sesion) {
    return router.createUrlTree(['/auth/login']);
  }

  return !roles || roles.includes(sesion.rol)
    ? true
    : router.createUrlTree(['/home']);
};
