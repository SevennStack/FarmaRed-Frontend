import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

export interface Sucursal {
  id: number;
  nombre: string;
  direccion: string;
}

@Injectable({ providedIn: 'root' })
export class SucursalesService {
  private readonly http = inject(HttpClient);
  private readonly ruta = `${environment.apiUrl}/sucursales`;

  consultar(): Observable<Sucursal[]> {
    return this.http.get<Sucursal[]>(this.ruta);
  }
}
