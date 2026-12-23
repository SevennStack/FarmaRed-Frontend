import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

export interface RegistroProveedor {
  nombre: string;
  nit: string;
  telefono: string;
}

export interface Proveedor extends RegistroProveedor {
  id: number;
}

@Injectable({ providedIn: 'root' })
export class ProveedoresService {
  private readonly http = inject(HttpClient);
  private readonly ruta = `${environment.apiUrl}/proveedores`;

  consultar(): Observable<Proveedor[]> {
    return this.http.get<Proveedor[]>(this.ruta);
  }

  registrar(datos: RegistroProveedor): Observable<Proveedor> {
    return this.http.post<Proveedor>(this.ruta, datos);
  }
}
