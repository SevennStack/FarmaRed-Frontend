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

export interface DetalleExistencia {
  id: number;
  numero: string;
  cantidad: number;
  costo: number;
  proveedor: string;
  /** Fecha LocalDate del backend en formato YYYY-MM-DD. */
  fechaVencimiento: string;
  vencido: boolean;
}

export interface Existencia {
  productoId: number;
  codigo: string;
  producto: string;
  presentacion: string;
  sucursalId: number;
  sucursal: string;
  disponibles: number;
  vencidas: number;
  lotes: DetalleExistencia[];
}

export interface PaginaLotes {
  contenido: Lote[];
  totalElementos: number;
  totalPaginas: number;
  pagina: number;
  tamanio: number;
}

export interface AlertaLote {
  id: number;
  productoId: number;
  producto: string;
  numero: string;
  cantidad: number;
  fechaVencimiento: string;
  /** Cero si vence hoy; negativo si ya venció. */
  diasRestantes: number;
  estado: 'POR_VENCER' | 'VENCIDO';
}

/** Lote de cualquier sucursal, para el reporte del administrador general. */
export interface LotePorVencer {
  id: number;
  sucursalId: number;
  sucursal: string;
  productoId: number;
  producto: string;
  numero: string;
  cantidad: number;
  fechaVencimiento: string;
  estado: AlertaLote['estado'];
}

export interface PaginaLotesPorVencer {
  contenido: LotePorVencer[];
  totalElementos: number;
  totalPaginas: number;
  pagina: number;
  tamanio: number;
}

/** Las fechas van juntas. Sin ellas, la API usa los próximos 30 días. */
export interface FiltrosLotesPorVencer {
  sucursalId?: number;
  fechaDesde?: string;
  fechaHasta?: string;
  pagina?: number;
  tamanio?: number;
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

  consultarExistencias(productoId?: number, sucursalId?: number): Observable<Existencia[]> {
    const params: Record<string, number> = {};
    if (productoId !== undefined) params['productoId'] = productoId;
    if (sucursalId !== undefined) params['sucursalId'] = sucursalId;
    return this.http.get<Existencia[]>(`${this.ruta}/existencias`, { params });
  }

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

  /** La API usa la sucursal del gerente que inició sesión. */
  consultarAlertas(): Observable<AlertaLote[]> {
    return this.http.get<AlertaLote[]>(`${this.ruta}/alertas`);
  }

  /** De una sucursal o de todas, primero el que vence antes. */
  consultarPorVencer(filtros: FiltrosLotesPorVencer = {}): Observable<PaginaLotesPorVencer> {
    const { sucursalId, fechaDesde, fechaHasta, pagina = 0, tamanio = 10 } = filtros;
    const params = {
      ...(sucursalId ? { sucursalId } : {}),
      ...(fechaDesde && fechaHasta ? { fechaDesde, fechaHasta } : {}),
      pagina,
      tamanio,
    };
    return this.http.get<PaginaLotesPorVencer>(`${environment.apiUrl}/reportes/lotes-por-vencer`, {
      params,
    });
  }
}
