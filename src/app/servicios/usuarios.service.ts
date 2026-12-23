import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { Rol } from './autenticacion.service';

export interface Usuario {
  id: number;
  nombreCompleto: string;
  nombreUsuario: string;
  rol: Rol;
  activo: boolean;
  sucursalId: number | null;
  sucursal: string | null;
}

export interface SolicitudUsuario {
  nombreCompleto: string;
  nombreUsuario: string;
  /** Al modificar, vacía para conservar la actual. */
  contrasena: string;
  rol: Rol;
  sucursalId: number | null;
}

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly http = inject(HttpClient);
  private readonly ruta = `${environment.apiUrl}/usuarios`;

  registrar(datos: SolicitudUsuario): Observable<Usuario> {
    return this.http.post<Usuario>(this.ruta, datos);
  }

  consultar(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(this.ruta);
  }

  modificar(id: number, datos: SolicitudUsuario): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.ruta}/${id}`, datos);
  }

  desactivar(id: number): Observable<Usuario> {
    return this.http.patch<Usuario>(`${this.ruta}/${id}/desactivacion`, null);
  }
}
