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
  descuento: number;
  total: number;
}

/** Datos que el cajero envía para confirmar una venta, su receta y afiliación opcionales. */
export interface SolicitudVenta {
  lineas: { productoId: number; cantidad: number }[];
  clienteAfiliado: boolean;
  numeroTarjeta?: string;
  numeroColegiado?: string;
  nombrePaciente?: string;
}

@Injectable({ providedIn: 'root' })
export class VentasService {
  private readonly http = inject(HttpClient);

  buscarProductos(texto: string) {
    return this.http.get<ProductoParaVenta[]>(`${environment.apiUrl}/ventas/productos`, {
      params: { texto },
    });
  }

  confirmar(solicitud: SolicitudVenta) {
    return this.http.post<VentaRegistrada>(`${environment.apiUrl}/ventas`, solicitud);
  }
}
