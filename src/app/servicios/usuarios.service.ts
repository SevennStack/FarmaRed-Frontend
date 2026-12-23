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
}
