import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

export interface EstadoApi {
  estado: string;
}

/** Comprueba que la API responde. */
@Injectable({ providedIn: 'root' })
export class EstadoService {
  private readonly http = inject(HttpClient);

  consultar(): Observable<EstadoApi> {
    return this.http.get<EstadoApi>(`${environment.apiUrl}/estado`);
  }
}
