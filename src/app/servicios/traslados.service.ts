import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

/** No incluye el destino: la API usa la sucursal del gerente que inicio sesion. */
export interface SolicitudTraslado {
  origenId: number;
  productoId: number;
  cantidad: number;
}

export type EstadoTraslado = 'SOLICITADO' | 'APROBADO' | 'ENVIADO' | 'RECIBIDO' | 'RECHAZADO';

export interface Traslado extends SolicitudTraslado {
  id: number;
  producto: string;
  origen: string;
  destinoId: number;
  destino: string;
  estado: EstadoTraslado;
  motivoRechazo?: string | null;
  ultimaActualizacion?: string | null;
}

export interface PaginaTraslados {
  contenido: Traslado[];
  totalElementos: number;
  totalPaginas: number;
  pagina: number;
  tamanio: number;
}

export interface CambioEstadoTraslado {
  estado: string;
  fechaHora: string;
  responsable: string;
}

@Injectable({ providedIn: 'root' })
export class TrasladosService {
  private readonly http = inject(HttpClient);
  private readonly ruta = `${environment.apiUrl}/traslados`;
  private readonly rutaReportes = `${environment.apiUrl}/reportes`;

  solicitar(datos: SolicitudTraslado): Observable<Traslado> {
    return this.http.post<Traslado>(this.ruta, datos);
  }

  /** Solo las que esperan una decisión y salen de la sucursal del gerente. */
  consultarSolicitudes(pagina = 0, tamanio = 10): Observable<PaginaTraslados> {
    return this.http.get<PaginaTraslados>(`${this.ruta}/solicitudes`, {
      params: { pagina, tamanio },
    });
  }

  /** Solicitudes de la sucursal del gerente, en cualquier estado. */
  consultarMisSolicitudes(pagina = 0, tamanio = 10): Observable<PaginaTraslados> {
    return this.http.get<PaginaTraslados>(`${this.ruta}/mis-solicitudes`, {
      params: { pagina, tamanio },
    });
  }

  /** Consulta traslados por uno o más estados y fecha de su última actualización. */
  consultarReporte(estados: EstadoTraslado[], fechaDesde: string, fechaHasta: string, pagina = 0,
    tamanio = 10): Observable<PaginaTraslados> {
    let params = new HttpParams().set('pagina', pagina).set('tamanio', tamanio);
    for (const estado of estados) {
      params = params.append('estados', estado);
    }
    if (fechaDesde) {
      params = params.set('fechaDesde', fechaDesde);
    }
    if (fechaHasta) {
      params = params.set('fechaHasta', fechaHasta);
    }
    return this.http.get<PaginaTraslados>(`${this.rutaReportes}/traslados`, { params });
  }

  /** Consulta los cambios de estado de un traslado en orden cronológico. */
  consultarHistorial(id: number): Observable<CambioEstadoTraslado[]> {
    return this.http.get<CambioEstadoTraslado[]>(`${this.rutaReportes}/traslados/${id}/historial`);
  }

  aprobar(id: number): Observable<Traslado> {
    return this.http.patch<Traslado>(`${this.ruta}/${id}/aprobacion`, null);
  }

  /** Solo los traslados aprobados que salen de la sucursal del bodeguero. */
  consultarEnvios(pagina = 0, tamanio = 10): Observable<PaginaTraslados> {
    return this.http.get<PaginaTraslados>(`${this.ruta}/envios`, {
      params: { pagina, tamanio },
    });
  }

  enviar(id: number): Observable<Traslado> {
    return this.http.patch<Traslado>(`${this.ruta}/${id}/envio`, null);
  }

  /** Solo los traslados enviados hacia la sucursal del bodeguero. */
  consultarRecepciones(pagina = 0, tamanio = 10): Observable<PaginaTraslados> {
    return this.http.get<PaginaTraslados>(`${this.ruta}/recepciones`, {
      params: { pagina, tamanio },
    });
  }

  /** Mueve las existencias del origen al destino. */
  recibir(id: number): Observable<Traslado> {
    return this.http.patch<Traslado>(`${this.ruta}/${id}/recepcion`, null);
  }

  rechazar(id: number, motivo: string): Observable<Traslado> {
    return this.http.patch<Traslado>(`${this.ruta}/${id}/rechazo`, { motivo });
  }
}
