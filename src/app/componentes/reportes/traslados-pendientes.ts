import { DatePipe, TitleCasePipe } from '@angular/common';
import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';

import { leerError } from '../../servicios/error-api';
import {
  CambioEstadoTraslado,
  EstadoTraslado,
  PaginaTraslados,
  Traslado,
  TrasladosService,
} from '../../servicios/traslados.service';
import { Aviso } from '../comunes/aviso';
import { Paginacion } from '../comunes/paginacion';

@Component({
  selector: 'app-reporte-traslados-pendientes',
  imports: [Aviso, Paginacion, DatePipe, TitleCasePipe],
  templateUrl: './traslados-pendientes.html',
  styles: `
    .descripcion {
      color: #fff;
    }
    .filtros {
      display: grid;
      gap: 1rem;
      margin-bottom: 1rem;
    }
    .estados {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      margin: 0;
      padding: 1rem;
      border: 1px solid var(--borde);
      border-radius: var(--redondeo);
    }
    .estado-opcion {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 2.75rem;
      padding: 0.5rem 0.9rem;
      color: var(--petroleo);
      background: #fff;
      border: 1px solid var(--borde);
      border-radius: var(--redondeo);
      font-weight: 700;
      cursor: pointer;
      transition: color 150ms ease, background-color 150ms ease, border-color 150ms ease;
    }
    .estado-opcion:hover {
      border-color: var(--verde);
    }
    .estado-opcion:focus-within {
      outline: 3px solid var(--coral);
      outline-offset: 2px;
    }
    .estado-opcion.seleccionado {
      color: #fff;
      background: var(--petroleo);
      border-color: var(--petroleo);
    }
    .estado-opcion.seleccionado:hover {
      background: var(--petroleo-oscuro);
      border-color: var(--petroleo-oscuro);
    }
    .estado-checkbox {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      margin: 0;
      opacity: 0;
      cursor: pointer;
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
      gap: 0.75rem;
    }
    dialog {
      width: min(42rem, calc(100vw - 2rem));
      max-height: calc(100dvh - 2rem);
      padding: 1.5rem;
      color: inherit;
      border: 0;
      border-radius: var(--redondeo);
      box-shadow: 0 1rem 3rem rgb(0 0 0 / 25%);
      overflow-y: auto;
    }
    dialog::backdrop {
      background: rgb(8 71 69 / 60%);
    }
    .historial-traslado {
      margin: 0;
      padding-left: 1.5rem;
    }
    .historial-traslado li {
      margin: 0.75rem 0;
      padding-left: 0.25rem;
    }
    .detalle-historial {
      display: grid;
      gap: 0.25rem;
    }
    .acciones-historial {
      display: flex;
      justify-content: flex-end;
      margin-top: 1.5rem;
    }
  `,
})
export class ReporteTrasladosPendientes {
  private readonly traslados = inject(TrasladosService);

  protected readonly error = signal('');
  protected readonly reporte = signal<PaginaTraslados | null>(null);
  protected readonly cargando = signal(false);
  protected readonly tamanioPagina = 10;
  protected readonly estadosDisponibles: { estado: EstadoTraslado; etiqueta: string }[] = [
    { estado: 'SOLICITADO', etiqueta: 'Solicitado' },
    { estado: 'APROBADO', etiqueta: 'Aprobado' },
    { estado: 'ENVIADO', etiqueta: 'Enviado' },
    { estado: 'RECIBIDO', etiqueta: 'Recibido' },
    { estado: 'RECHAZADO', etiqueta: 'Rechazado' },
  ];
  protected readonly estadosSeleccionados = signal<EstadoTraslado[]>(['SOLICITADO', 'APROBADO', 'ENVIADO']);
  protected readonly fechaDesde = signal('');
  protected readonly fechaHasta = signal('');
  protected readonly trasladoSeleccionado = signal<Traslado | null>(null);
  protected readonly historial = signal<CambioEstadoTraslado[]>([]);
  protected readonly cargandoHistorial = signal(false);
  protected readonly errorHistorial = signal('');

  private readonly dialogoHistorial = viewChild.required<ElementRef<HTMLDialogElement>>('dialogoHistorial');

  constructor() {
    this.cargar();
  }

  protected cargar(pagina = 0): void {
    this.error.set('');
    if (!this.estadosSeleccionados().length) {
      this.error.set('Selecciona al menos un estado para consultar el reporte.');
      return;
    }
    if (this.fechaDesde() && this.fechaHasta() && this.fechaDesde() > this.fechaHasta()) {
      this.error.set('La fecha inicial no puede ser posterior a la fecha final.');
      return;
    }
    this.cargando.set(true);
    this.traslados.consultarReporte(this.estadosSeleccionados(), this.fechaDesde(), this.fechaHasta(), pagina,
      this.tamanioPagina).subscribe({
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

  protected cambiarEstado(estado: EstadoTraslado, evento: Event): void {
    const seleccionado = (evento.target as HTMLInputElement).checked;
    this.estadosSeleccionados.update((estados) =>
      seleccionado ? [...estados, estado] : estados.filter((actual) => actual !== estado),
    );
  }

  protected actualizarFechaDesde(evento: Event): void {
    this.fechaDesde.set((evento.target as HTMLInputElement).value);
  }

  protected actualizarFechaHasta(evento: Event): void {
    this.fechaHasta.set((evento.target as HTMLInputElement).value);
  }

  protected restablecerFiltros(): void {
    this.estadosSeleccionados.set(['SOLICITADO', 'APROBADO', 'ENVIADO']);
    this.fechaDesde.set('');
    this.fechaHasta.set('');
    this.cargar();
  }

  protected abrirHistorial(traslado: Traslado): void {
    this.trasladoSeleccionado.set(traslado);
    this.historial.set([]);
    this.errorHistorial.set('');
    this.cargandoHistorial.set(true);
    this.dialogoHistorial().nativeElement.showModal();
    this.traslados.consultarHistorial(traslado.id).subscribe({
      next: (historial) => {
        this.historial.set(historial);
        this.cargandoHistorial.set(false);
      },
      error: (falla) => {
        this.cargandoHistorial.set(false);
        this.errorHistorial.set(leerError(falla).mensaje);
      },
    });
  }

  protected cerrarHistorial(): void {
    this.trasladoSeleccionado.set(null);
    this.historial.set([]);
    this.errorHistorial.set('');
    this.cargandoHistorial.set(false);
  }
}