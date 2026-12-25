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

@Injectable({ providedIn: 'root' })
export class TrasladosService {
  private readonly http = inject(HttpClient);
  private readonly ruta = `${environment.apiUrl}/traslados`;

  solicitar(datos: SolicitudTraslado): Observable<Traslado> {
    return this.http.post<Traslado>(this.ruta, datos);
  }
}
