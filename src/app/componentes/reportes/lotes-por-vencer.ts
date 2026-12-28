import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';

import { leerError } from '../../servicios/error-api';
import {
  FiltrosLotesPorVencer,
  LotesService,
  PaginaLotesPorVencer,
} from '../../servicios/lotes.service';
import { SucursalesService } from '../../servicios/sucursales.service';
import { Aviso } from '../comunes/aviso';
import { Paginacion } from '../comunes/paginacion';

/** Lotes con existencia de toda la cadena, por sucursal y fecha de vencimiento. */
@Component({
  selector: 'app-reporte-lotes-por-vencer',
  imports: [Aviso, DatePipe, Paginacion],
  templateUrl: './lotes-por-vencer.html',
  styles: `
    .descripcion {
      color: #fff;
    }
    .filtros {
      display: grid;
      grid-template-columns: minmax(0, 2fr) auto;
      gap: 1rem;
      margin-bottom: 0;
    }
    .campos {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr));
      gap: 1rem;
    }
    .campos label {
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
export class ReporteLotesPorVencer {
  private readonly lotes = inject(LotesService);

  protected readonly error = signal('');
  protected readonly reporte = signal<PaginaLotesPorVencer | null>(null);
  protected readonly cargando = signal(false);
  protected readonly tamanioPagina = 10;
  protected readonly sucursales = toSignal(
    inject(SucursalesService)
      .consultar()
      .pipe(catchError(() => of([]))),
    { initialValue: [] },
  );
  /** Cero son todas. */
  protected readonly sucursalId = signal(0);
  protected readonly fechaDesde = signal('');
  protected readonly fechaHasta = signal('');
  /** Los del último reporte. Al cambiar de página no cuenta lo que se esté editando. */
  private aplicados: FiltrosLotesPorVencer = {};

  constructor() {
    this.cargar();
  }

  protected aplicar(): void {
    const fechaDesde = this.fechaDesde();
    const fechaHasta = this.fechaHasta();
    if (!fechaDesde !== !fechaHasta) {
      this.error.set('Selecciona la fecha inicial y la fecha final.');
      return;
    }
    if (fechaDesde > fechaHasta) {
      this.error.set('La fecha inicial no puede ser posterior a la fecha final.');
      return;
    }
    this.aplicados = { sucursalId: this.sucursalId(), fechaDesde, fechaHasta };
    this.cargar();
  }

  protected restablecer(): void {
    this.sucursalId.set(0);
    this.fechaDesde.set('');
    this.fechaHasta.set('');
    this.aplicar();
  }

  protected cargar(pagina = 0): void {
    this.error.set('');
    this.cargando.set(true);
    this.lotes
      .consultarPorVencer({ ...this.aplicados, pagina, tamanio: this.tamanioPagina })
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

  protected valorDe(evento: Event): string {
    return (evento.target as HTMLInputElement | HTMLSelectElement).value;
  }
}
