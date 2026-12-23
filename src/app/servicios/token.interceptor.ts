import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { environment } from '../../environments/environment';
import { AutenticacionService } from './autenticacion.service';

/** Envía el token a la API. Si ya no es válido, borra la sesión y vuelve al inicio de sesión. */
export const tokenInterceptor: HttpInterceptorFn = (solicitud, siguiente) => {
  const autenticacion = inject(AutenticacionService);
  const router = inject(Router);
  const token = autenticacion.sesion()?.token;
  if (!token || !solicitud.url.startsWith(environment.apiUrl)) {
    return siguiente(solicitud);
  }
  return siguiente(solicitud.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    catchError((falla: HttpErrorResponse) => {
      if (falla.status === 401) {
        autenticacion.olvidar();
        router.navigateByUrl('/inicio-sesion');
      }
      return throwError(() => falla);
    }),
  );
};
