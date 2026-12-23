import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

export interface SolicitudProducto {
  codigo: string;
  nombre: string;
  presentacion: string;
  precio: number;
  categoria: string;
  requiereReceta: boolean;
  existenciaMinima: number;
}

export interface Producto extends SolicitudProducto {
  id: number;
  activo: boolean;
}

@Injectable({ providedIn: 'root' })
export class ProductosService {
  private readonly http = inject(HttpClient);
  private readonly ruta = `${environment.apiUrl}/productos`;

  registrar(datos: SolicitudProducto): Observable<Producto> {
    return this.http.post<Producto>(this.ruta, datos);
  }
}
