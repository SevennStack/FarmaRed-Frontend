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
  registrarTarjetaNueva?: boolean;
  numeroColegiado?: string;
  nombrePaciente?: string;
}

export type EstadoVenta = 'REGISTRADA' | 'ANULADA';

/** Datos de auditoría de una venta anulada que devuelve la API. */
export interface AnulacionRegistrada {
  ventaId: number;
  estado: 'ANULADA';
  motivo: string;
  fechaAnulacion: string;
  gerenteId: number;
  gerente: string;
}

/** Información visible en el listado del gerente. */
export interface VentaConsultada {
  id: number;
  fechaHora: string;
  cajero: string;
  total: number;
  estado: EstadoVenta;
  anulacion: AnulacionRegistrada | null;
}

export interface PaginaVentas {
  contenido: VentaConsultada[];
  totalElementos: number;
  totalPaginas: number;
  pagina: number;
  tamanio: number;
}

export interface ReporteVentasSucursal {
  sucursalId: number;
  sucursal: string;
  cantidadVentas: number;
  total: number;
}

export interface PaginaReporteVentas {
  contenido: ReporteVentasSucursal[];
  totalElementos: number;
  totalPaginas: number;
  pagina: number;
  tamanio: number;
}

export interface ProductoMasVendido {
  productoId: number;
  producto: string;
  cantidadVendida: number;
}

export interface PaginaProductosMasVendidos {
  contenido: ProductoMasVendido[];
  totalElementos: number;
  totalPaginas: number;
  pagina: number;
  tamanio: number;
}

export interface FiltrosVenta {
  id?: number;
  fecha?: string;
  estado?: EstadoVenta;
  pagina?: number;
  tamanio?: number;
}

export interface SolicitudAnulacion {
  motivo: string;
}

export type RespuestaAnulacion = AnulacionRegistrada;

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

  consultar(filtros: FiltrosVenta = {}) {
    const params: Record<string, string> = {
      pagina: String(filtros.pagina ?? 0),
      tamanio: String(filtros.tamanio ?? 10),
    };
    if (filtros.id !== undefined) params['id'] = String(filtros.id);
    if (filtros.fecha) params['fecha'] = filtros.fecha;
    if (filtros.estado) params['estado'] = filtros.estado;

    return this.http.get<PaginaVentas>(`${environment.apiUrl}/ventas`, { params });
  }

  consultarReporteSucursal(fechaDesde: string, fechaHasta: string, pagina = 0, tamanio = 10) {
    return this.http.get<PaginaReporteVentas>(`${environment.apiUrl}/reportes/ventas`, {
      params: { fechaDesde, fechaHasta, pagina, tamanio },
    });
  }

  consultarProductosMasVendidos(fechaDesde: string, fechaHasta: string, pagina = 0, tamanio = 10) {
    return this.http.get<PaginaProductosMasVendidos>(`${environment.apiUrl}/reportes/productos-mas-vendidos`, {
      params: { fechaDesde, fechaHasta, pagina, tamanio },
    });
  }

  anular(id: number, solicitud: SolicitudAnulacion) {
    return this.http.post<RespuestaAnulacion>(
      `${environment.apiUrl}/ventas/${id}/anulacion`,
      solicitud,
    );
  }
}
