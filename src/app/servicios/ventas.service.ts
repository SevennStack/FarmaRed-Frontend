import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

import { environment } from '../../environments/environment';

export interface ProductoParaVenta {
  id: number;
  codigo: string;
  nombre: string;
  presentacion: string;
  precio: number;
  requiereReceta: boolean;
  existencia: number;
}

export interface VentaRegistrada {
  id: number;
  fechaHora: string;
  subtotal: number;
  total: number;
}

@Injectable({ providedIn: 'root' })
export class VentasService {
  private readonly http = inject(HttpClient);

  buscarProductos(texto: string) {
    return this.http.get<ProductoParaVenta[]>(`${environment.apiUrl}/ventas/productos`, {
      params: { texto },
    });
  }

  confirmar(lineas: { productoId: number; cantidad: number }[]) {
    return this.http.post<VentaRegistrada>(`${environment.apiUrl}/ventas`, { lineas });
  }
}
