import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Subject, catchError, finalize, of, switchMap, tap } from 'rxjs';

import { Aviso } from '../comunes/aviso';
import { Campo } from '../comunes/campo';
import { Paginacion } from '../comunes/paginacion';
import { leerError } from '../../servicios/error-api';
import {
  EstadoVenta,
  FiltrosVenta,
  PaginaVentas,
  RespuestaAnulacion,
  VentasService,
  VentaConsultada,
} from '../../servicios/ventas.service';

interface Busqueda {
  filtros: FiltrosVenta;
  conservarError: boolean;
}

@Component({
  selector: 'app-ventas',
  imports: [Aviso, Campo, DatePipe, DecimalPipe, FormsModule, Paginacion],
  templateUrl: './ventas.html',
  styleUrl: './ventas.css',
})
export class Ventas {
  private readonly servicio = inject(VentasService);
  private readonly destruir = inject(DestroyRef);
  private readonly busquedas = new Subject<Busqueda>();
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogoAnulacion');
  private readonly dialogoAuditoria =
    viewChild.required<ElementRef<HTMLDialogElement>>('dialogoAuditoria');
  private readonly campoMotivo = viewChild<ElementRef<HTMLTextAreaElement>>('motivoAnulacion');
  private botonQueAbrio: HTMLButtonElement | null = null;

  protected readonly resultados = signal<PaginaVentas | null>(null);
  protected readonly error = signal('');
  protected readonly mensaje = signal('');
  protected readonly consultando = signal(false);
  protected readonly anulando = signal(false);
  protected readonly seleccionada = signal<VentaConsultada | null>(null);
  protected readonly motivo = signal('');
  protected readonly idFiltro = signal('');
  protected readonly fechaFiltro = signal('');
  protected readonly estadoFiltro = signal<EstadoVenta | ''>('');
  protected readonly tamanioPagina = 10;

  private filtrosActivos: FiltrosVenta = { pagina: 0, tamanio: this.tamanioPagina };

  constructor() {
    this.busquedas
      .pipe(
        switchMap(({ filtros, conservarError }) => {
          this.consultando.set(true);
          if (!conservarError) this.error.set('');
          return this.servicio.consultar(filtros).pipe(
            switchMap((pagina) => {
              const solicitada = filtros.pagina ?? 0;
              if (
                solicitada > 0 &&
                (pagina.totalPaginas === 0 || solicitada >= pagina.totalPaginas)
              ) {
                return this.servicio.consultar({
                  ...filtros,
                  pagina: Math.max(0, pagina.totalPaginas - 1),
                });
              }
              return of(pagina);
            }),
            tap((pagina) => {
              this.resultados.set(pagina);
              this.filtrosActivos = { ...this.filtrosActivos, pagina: pagina.pagina };
            }),
            catchError((falla: unknown) => {
              this.resultados.set(null);
              this.error.set(leerError(falla).mensaje);
              return EMPTY;
            }),
            finalize(() => this.consultando.set(false)),
          );
        }),
        takeUntilDestroyed(this.destruir),
      )
      .subscribe();

    this.busquedas.next({ filtros: this.filtrosActivos, conservarError: false });
  }

  protected consultar(): void {
    if (this.consultando()) return;
    const textoId = this.idFiltro().trim();
    let id: number | undefined;
    if (textoId) {
      id = Number(textoId);
      if (!Number.isSafeInteger(id) || id <= 0) {
        this.error.set('El número de venta debe ser un identificador entero positivo.');
        return;
      }
    }

    const filtros: FiltrosVenta = {
      ...(id === undefined ? {} : { id }),
      ...(this.fechaFiltro() ? { fecha: this.fechaFiltro() } : {}),
      ...(this.estadoFiltro() ? { estado: this.estadoFiltro() as EstadoVenta } : {}),
      pagina: 0,
      tamanio: this.tamanioPagina,
    };
    this.filtrosActivos = filtros;
    this.mensaje.set('');
    this.busquedas.next({ filtros, conservarError: false });
  }

  protected limpiarFiltros(): void {
    this.idFiltro.set('');
    this.fechaFiltro.set('');
    this.estadoFiltro.set('');
    this.consultar();
  }

  protected cambiarPagina(pagina: number): void {
    if (this.consultando() || pagina < 0) return;
    this.filtrosActivos = { ...this.filtrosActivos, pagina };
    this.busquedas.next({ filtros: this.filtrosActivos, conservarError: false });
  }

  protected abrirAnulacion(venta: VentaConsultada, evento: Event): void {
    if (venta.estado !== 'REGISTRADA' || this.anulando()) return;
    this.seleccionada.set(venta);
    this.motivo.set('');
    this.error.set('');
    this.botonQueAbrio =
      evento.currentTarget instanceof HTMLButtonElement ? evento.currentTarget : null;
    this.dialogo().nativeElement.showModal();
    queueMicrotask(() => this.campoMotivo()?.nativeElement.focus());
  }

  protected abrirAuditoria(venta: VentaConsultada, evento: Event): void {
    if (!this.esAnulacionValida(venta)) return;
    this.seleccionada.set(venta);
    this.botonQueAbrio =
      evento.currentTarget instanceof HTMLButtonElement ? evento.currentTarget : null;
    this.dialogoAuditoria().nativeElement.showModal();
  }

  protected cerrarDialogo(): void {
    if (this.anulando()) return;
    this.dialogo().nativeElement.close();
  }

  protected protegerCierreMientrasAnula(evento: Event): void {
    if (this.anulando()) evento.preventDefault();
  }

  protected dialogoCerrado(): void {
    this.seleccionada.set(null);
    this.motivo.set('');
    const boton = this.botonQueAbrio;
    this.botonQueAbrio = null;
    queueMicrotask(() => {
      if (boton?.isConnected) boton.focus();
      else document.querySelector<HTMLElement>('#titulo-resultados')?.focus();
    });
  }

  protected auditoriaCerrada(): void {
    this.seleccionada.set(null);
    const boton = this.botonQueAbrio;
    this.botonQueAbrio = null;
    queueMicrotask(() => {
      if (boton?.isConnected) boton.focus();
      else document.querySelector<HTMLElement>('#titulo-resultados')?.focus();
    });
  }

  protected motivoValido(): boolean {
    const texto = this.motivo().trim();
    return texto.length > 0 && texto.length <= 250;
  }

  protected confirmarAnulacion(): void {
    const venta = this.seleccionada();
    const motivo = this.motivo().trim();
    if (!venta || !motivo || motivo.length > 250 || this.anulando()) return;

    this.anulando.set(true);
    this.error.set('');
    this.servicio
      .anular(venta.id, { motivo })
      .pipe(finalize(() => this.anulando.set(false)))
      .subscribe({
        next: (respuesta) => this.anulacionExitosa(respuesta),
        error: (falla: unknown) => this.anulacionFallida(falla),
      });
  }

  protected esAnulacionValida(venta: VentaConsultada): boolean {
    return venta.estado === 'ANULADA' && venta.anulacion !== null;
  }

  private anulacionExitosa(respuesta: RespuestaAnulacion): void {
    const venta = this.seleccionada();
    if (!venta) return;
    const anulada: VentaConsultada = { ...venta, estado: 'ANULADA', anulacion: respuesta };
    this.reflejarAnulacion(anulada);
    this.dialogo().nativeElement.close();
    this.mensaje.set(`La venta ${venta.id} quedó anulada y el inventario se restituyó.`);
    this.consultarDeNuevo(true);
  }

  private anulacionFallida(falla: unknown): void {
    const estado = falla instanceof HttpErrorResponse ? falla.status : 0;
    if (estado === 409) {
      this.dialogo().nativeElement.close();
      this.error.set('La venta ya fue anulada por otra operación. Se actualizará el listado.');
      this.consultarDeNuevo(true);
      return;
    }
    if (estado === 400) {
      this.error.set(leerError(falla).mensaje);
    } else if (estado === 401) {
      this.error.set('Tu sesión ya no es válida. Inicia sesión de nuevo.');
    } else if (estado === 403) {
      this.error.set('Solo el gerente de la sucursal puede anular esta venta.');
    } else if (estado === 404) {
      this.error.set('No se encontró la venta. Actualiza el listado e inténtalo de nuevo.');
    } else {
      this.error.set(leerError(falla).mensaje);
    }
  }

  private reflejarAnulacion(ventaAnulada: VentaConsultada): void {
    this.resultados.update((pagina) => {
      if (!pagina) return pagina;
      const excluidaPorFiltro = this.filtrosActivos.estado === 'REGISTRADA';
      const contenido = excluidaPorFiltro
        ? pagina.contenido.filter((venta) => venta.id !== ventaAnulada.id)
        : pagina.contenido.map((venta) => (venta.id === ventaAnulada.id ? ventaAnulada : venta));
      const totalElementos = excluidaPorFiltro
        ? Math.max(0, pagina.totalElementos - 1)
        : pagina.totalElementos;
      return {
        ...pagina,
        contenido,
        totalElementos,
        totalPaginas: Math.ceil(totalElementos / pagina.tamanio),
      };
    });
  }

  private consultarDeNuevo(conservarError: boolean): void {
    this.busquedas.next({ filtros: this.filtrosActivos, conservarError });
  }
}
