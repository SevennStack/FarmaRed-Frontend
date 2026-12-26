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

export interface AlertaProducto {
  id: number;
  codigo: string;
  nombre: string;
  presentacion: string;
  /** Unidades vigentes en la sucursal; no cuenta las vencidas. */
  existencia: number;
  existenciaMinima: number;
}

@Injectable({ providedIn: 'root' })
export class ProductosService {
  private readonly http = inject(HttpClient);
  private readonly ruta = `${environment.apiUrl}/productos`;

  /** Un texto o una categoría vacíos no filtran. */
  consultar(texto = '', categoria = ''): Observable<Producto[]> {
    return this.http.get<Producto[]>(this.ruta, { params: { texto, categoria } });
  }

  consultarCategorias(): Observable<string[]> {
    return this.http.get<string[]>(`${this.ruta}/categorias`);
  }

  /** La API usa la sucursal del gerente que inició sesión. */
  consultarAlertas(): Observable<AlertaProducto[]> {
    return this.http.get<AlertaProducto[]>(`${this.ruta}/alertas`);
  }

  registrar(datos: SolicitudProducto): Observable<Producto> {
    return this.http.post<Producto>(this.ruta, datos);
  }

  modificar(id: number, datos: SolicitudProducto): Observable<Producto> {
    return this.http.put<Producto>(`${this.ruta}/${id}`, datos);
  }

  darDeBaja(id: number): Observable<Producto> {
    return this.http.patch<Producto>(`${this.ruta}/${id}/baja`, null);
  }
}
