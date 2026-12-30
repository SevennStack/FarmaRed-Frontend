import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, of, tap } from 'rxjs';

import { environment } from '../../environments/environment';

export type Rol = 'ADMINISTRADOR_GENERAL' | 'GERENTE' | 'CAJERO' | 'BODEGUERO';

export interface Sesion {
  token: string;
  nombreCompleto: string;
  rol: Rol;
  /** Vacía para el administrador general. */
  sucursal: string | null;
}

const CLAVE = 'farmared.sesion';

/** Guarda la sesión del usuario. Dura mientras la pestaña esté abierta. */
@Injectable({ providedIn: 'root' })
export class AutenticacionService {
  private readonly http = inject(HttpClient);
  private readonly actual = signal<Sesion | null>(recuperar());

  readonly sesion = this.actual.asReadonly();

  iniciar(nombreUsuario: string, contrasena: string): Observable<Sesion> {
    return this.http
      .post<Sesion>(`${environment.apiUrl}/autenticacion/inicio`, { nombreUsuario, contrasena })
      .pipe(
        tap((sesion) => {
          sessionStorage.setItem(CLAVE, JSON.stringify(sesion));
          this.actual.set(sesion);
        }),
      );
  }

  /** Anula el token en la API y borra la sesión, aunque no haya conexión. */
  cerrar(): Observable<void> {
    return this.http.post<void>(`${environment.apiUrl}/autenticacion/cierre`, null).pipe(
      catchError(() => of(undefined)),
      tap(() => this.olvidar()),
    );
  }

  /** Borra la sesión de este navegador. */
  olvidar(): void {
    sessionStorage.removeItem(CLAVE);
    this.actual.set(null);
  }
}

function recuperar(): Sesion | null {
  const guardada = sessionStorage.getItem(CLAVE);
  return guardada ? JSON.parse(guardada) : null;
}
