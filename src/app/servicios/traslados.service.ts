import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

/** No incluye el destino: la API usa la sucursal del gerente que inició sesión. */
export interface SolicitudTraslado {
  origenId: number;
  productoId: number;
  cantidad: number;
}

export interface Traslado extends SolicitudTraslado {
  id: number;
  producto: string;
  origen: string;
  destinoId: number;
  destino: string;
  estado: string;
}

export interface PaginaTraslados {
  contenido: Traslado[];
  totalElementos: number;
  totalPaginas: number;
  pagina: number;
  tamanio: number;
}

@Injectable({ providedIn: 'root' })
export class TrasladosService {
  private readonly http = inject(HttpClient);
  private readonly ruta = `${environment.apiUrl}/traslados`;

  solicitar(datos: SolicitudTraslado): Observable<Traslado> {
    return this.http.post<Traslado>(this.ruta, datos);
  }

  /** Solo las que esperan una decisión y salen de la sucursal del gerente. */
  consultarSolicitudes(pagina = 0, tamanio = 10): Observable<PaginaTraslados> {
    return this.http.get<PaginaTraslados>(`${this.ruta}/solicitudes`, {
      params: { pagina, tamanio },
    });
  }

  aprobar(id: number): Observable<Traslado> {
    return this.http.patch<Traslado>(`${this.ruta}/${id}/aprobacion`, null);
  }

  rechazar(id: number, motivo: string): Observable<Traslado> {
    return this.http.patch<Traslado>(`${this.ruta}/${id}/rechazo`, { motivo });
  }
}
