import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

export interface RegistroLote {
  productoId: number;
  numero: string;
  cantidad: number;
  costo: number;
  fechaVencimiento: string;
  proveedorId: number;
}

export interface Lote extends RegistroLote {
  id: number;
  producto: string;
  proveedor: string;
  sucursalId: number;
  existencia: number;
}

export interface PaginaLotes {
  contenido: Lote[];
  totalElementos: number;
  totalPaginas: number;
  pagina: number;
  tamanio: number;
}

export interface FiltrosLotes {
  texto?: string;
  proveedorId?: number;
  pagina?: number;
  tamanio?: number;
}

@Injectable({ providedIn: 'root' })
export class LotesService {
  private readonly http = inject(HttpClient);
  private readonly ruta = `${environment.apiUrl}/lotes`;

  registrar(datos: RegistroLote): Observable<Lote> {
    return this.http.post<Lote>(this.ruta, datos);
  }

  consultar(filtros: FiltrosLotes = {}): Observable<PaginaLotes> {
    const params = {
      texto: filtros.texto ?? '',
      ...(filtros.proveedorId ? { proveedorId: filtros.proveedorId } : {}),
      pagina: filtros.pagina ?? 0,
      tamanio: filtros.tamanio ?? 10,
    };
    return this.http.get<PaginaLotes>(this.ruta, { params });
  }
}
