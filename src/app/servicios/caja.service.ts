import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

import { environment } from '../../environments/environment';

export type EstadoTurno = 'ABIERTO' | 'CERRADO';
export type ResultadoCierre = 'CUADRADA' | 'FALTANTE' | 'SOBRANTE';

export interface DatosTurno {
  fecha: string;
  estado: EstadoTurno;
  totalVendido: number | null;
  efectivoDeclarado: number | null;
  diferencia: number | null;
  resultado: ResultadoCierre | null;
}

export interface SolicitudCierreTurno {
  efectivoDeclarado: number;
}

@Injectable({ providedIn: 'root' })
export class CajaService {
  private readonly http = inject(HttpClient);

  consultarTurno() {
    return this.http.get<DatosTurno>(`${environment.apiUrl}/caja/turno`);
  }

  cerrarTurno(solicitud: SolicitudCierreTurno) {
    return this.http.post<DatosTurno>(`${environment.apiUrl}/caja/turno/cierre`, solicitud);
  }
}
