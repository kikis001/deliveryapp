import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { TokenStorageService } from './token-storage.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const tokenStorage = inject(TokenStorageService);
  const router = inject(Router);

  const perteneceAlBackend = request.url.startsWith(environment.api.baseUrl);
  const esPublica =
    request.url.includes('/auth/') ||
    request.url.includes('/autenticacion/') ||
    request.url.endsWith('/zona');
  const token = perteneceAlBackend && !esPublica ? tokenStorage.obtener() : null;

  const solicitud = token
    ? request.clone({
        setHeaders: { Authorization: `Bearer ${token}` },
      })
    : request;

  return next(solicitud).pipe(
    catchError((error: HttpErrorResponse) => {
      if (token && error.status === 401) {
        tokenStorage.eliminar();
        void router.navigate(['/auth/login']);
      }
      return throwError(() => error);
    }),
  );
};
