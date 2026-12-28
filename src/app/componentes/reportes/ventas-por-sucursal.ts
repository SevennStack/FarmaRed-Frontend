import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';

import { leerError } from '../../servicios/error-api';
import { PaginaReporteVentas, VentasService } from '../../servicios/ventas.service';
import { Aviso } from '../comunes/aviso';
import { Paginacion } from '../comunes/paginacion';

@Component({
  selector: 'app-reporte-ventas-por-sucursal',
  imports: [Aviso, DecimalPipe, Paginacion],
  templateUrl: './ventas-por-sucursal.html',
  styles: `
    .descripcion {
      color: #fff;
    }
    .filtros {
      display: grid;
      grid-template-columns: minmax(0, 2fr) auto;
      gap: 1rem;
    }
    .fechas {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
      gap: 1rem;
    }
    .fechas label {
      display: grid;
      gap: 0.35rem;
    }
    .acciones-filtros {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      align-self: end;
      gap: 0.75rem;
    }
    .acciones-filtros .boton {
      height: 2.75rem;
      min-height: 0;
      padding: 0 1rem;
    }
    @media (max-width: 40rem) {
      .filtros {
        grid-template-columns: minmax(0, 1fr);
      }
      .acciones-filtros {
        justify-content: stretch;
      }
      .acciones-filtros .boton {
        flex: 1 1 auto;
      }
    }
  `,
})
export class ReporteVentasPorSucursal {
  private readonly ventas = inject(VentasService);

  protected readonly error = signal('');
  protected readonly reporte = signal<PaginaReporteVentas | null>(null);
  protected readonly cargando = signal(false);
  protected readonly fechaDesde = signal('');
  protected readonly fechaHasta = signal('');
  protected readonly tamanioPagina = 10;

  protected cargar(pagina = 0): void {
    this.error.set('');
    if (!this.fechaDesde() || !this.fechaHasta()) {
      this.error.set('Selecciona la fecha inicial y la fecha final.');
      return;
    }
    if (this.fechaDesde() > this.fechaHasta()) {
      this.error.set('La fecha inicial no puede ser posterior a la fecha final.');
      return;
    }
    this.cargando.set(true);
    this.ventas
      .consultarReporteSucursal(this.fechaDesde(), this.fechaHasta(), pagina, this.tamanioPagina)
      .subscribe({
        next: (reporte) => {
          this.reporte.set(reporte);
          this.cargando.set(false);
        },
        error: (falla) => {
          this.reporte.set(null);
          this.error.set(leerError(falla).mensaje);
          this.cargando.set(false);
        },
      });
  }

  protected actualizarFechaDesde(evento: Event): void {
    this.fechaDesde.set((evento.target as HTMLInputElement).value);
  }

  protected actualizarFechaHasta(evento: Event): void {
    this.fechaHasta.set((evento.target as HTMLInputElement).value);
  }

  protected restablecerFiltros(): void {
    this.fechaDesde.set('');
    this.fechaHasta.set('');
    this.reporte.set(null);
    this.error.set('');
  }
}
