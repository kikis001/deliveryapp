import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, throwError } from 'rxjs';

export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  const snackBar = inject(MatSnackBar);

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      const esAuth =
        request.url.includes('/auth/registro') ||
        request.url.includes('/auth/acceso') ||
        request.url.includes('/autenticacion/');

      if (!esAuth && error.status !== 401) {
        let mensaje = 'No fue posible completar la operación.';
        if (error.status === 0) {
          mensaje = 'No hay conexión con el servidor.';
        } else if (error.error && !(error.error instanceof Blob)) {
          mensaje =
            error.error.detail ??
            error.error.mensaje ??
            error.message ??
            mensaje;
        }
        snackBar.open(mensaje, 'Cerrar', { duration: 4200 });
      }

      return throwError(() => error);
    }),
  );
};
