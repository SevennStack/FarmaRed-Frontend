import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  Subject,
  catchError,
  filter,
  finalize,
  fromEvent,
  map,
  of,
  startWith,
  switchMap,
} from 'rxjs';

import { CajaService, DatosTurno } from '../../../servicios/caja.service';
import { leerError } from '../../../servicios/error-api';
import {
  ProductoParaVenta,
  SolicitudVenta,
  VentaRegistrada,
  VentasService,
} from '../../../servicios/ventas.service';
import { Aviso } from '../../comunes/aviso';
import { Campo } from '../../comunes/campo';
import { Confirmacion } from '../../comunes/confirmacion';

type LineaCarrito = { producto: ProductoParaVenta; cantidad: number };

type Busqueda =
  | { estado: 'cargando' }
  | { estado: 'lista'; productos: ProductoParaVenta[] }
  | { estado: 'error'; mensaje: string };

type EstadoConsultaTurno = 'cargando' | 'abierto' | 'cerrado' | 'error';

@Component({
  selector: 'app-nueva-venta',
  imports: [Aviso, Campo, Confirmacion, DecimalPipe, ReactiveFormsModule],
  templateUrl: './nueva-venta.html',
  styleUrl: './nueva-venta.css',
})
export class NuevaVenta {
  private readonly ventas = inject(VentasService);
  private readonly caja = inject(CajaService);
  private readonly destruir = inject(DestroyRef);
  private readonly consultas = new Subject<string>();
  private readonly confirmacionTarjeta = viewChild.required(Confirmacion);
  private readonly solicitudTarjetaPendiente = signal<SolicitudVenta | null>(null);

  protected readonly texto = new FormControl('', { nonNullable: true });
  protected readonly numeroColegiado = new FormControl('', { nonNullable: true });
  protected readonly nombrePaciente = new FormControl('', { nonNullable: true });
  protected readonly numeroTarjeta = new FormControl('', { nonNullable: true });
  protected readonly clienteAfiliado = signal(false);
  protected readonly carrito = signal<LineaCarrito[]>([]);
  protected readonly errorCarrito = signal('');
  protected readonly confirmando = signal(false);
  protected readonly registrada = signal<VentaRegistrada | null>(null);
  protected readonly estadoTurno = signal<EstadoConsultaTurno>('cargando');
  protected readonly errorTurno = signal('');
  private consultaTurnoEnCurso = false;
  private turnoActual: DatosTurno | null = null;
  protected readonly requiereReceta = computed(() =>
    this.carrito().some(({ producto }) => producto.requiereReceta),
  );
  protected readonly subtotalEnCentavos = computed(() =>
    this.carrito().reduce((centavos, linea) => centavos + this.importeEnCentavos(linea), 0),
  );
  protected readonly subtotal = computed(() => this.subtotalEnCentavos() / 100);
  protected readonly descuentoEnCentavos = computed(() =>
    this.clienteAfiliado() ? Math.round(this.subtotalEnCentavos() * 0.1) : 0,
  );
  protected readonly descuento = computed(() => this.descuentoEnCentavos() / 100);
  protected readonly total = computed(
    () => (this.subtotalEnCentavos() - this.descuentoEnCentavos()) / 100,
  );
  protected readonly busqueda = toSignal(
    this.consultas.pipe(
      switchMap((texto) =>
        this.ventas.buscarProductos(texto).pipe(
          map((productos): Busqueda => ({ estado: 'lista', productos })),
          catchError((falla) =>
            of<Busqueda>({ estado: 'error', mensaje: leerError(falla).mensaje }),
          ),
          startWith<Busqueda>({ estado: 'cargando' }),
        ),
      ),
    ),
    { initialValue: { estado: 'cargando' } as Busqueda },
  );

  constructor() {
    this.actualizarTurno();
    fromEvent(document, 'visibilitychange')
      .pipe(
        filter(() => document.visibilityState === 'visible'),
        takeUntilDestroyed(this.destruir),
      )
      .subscribe(() => this.actualizarTurno());
    fromEvent(window, 'focus')
      .pipe(takeUntilDestroyed(this.destruir))
      .subscribe(() => this.actualizarTurno());
  }

  protected actualizarTurno(): void {
    if (this.consultaTurnoEnCurso || this.confirmando()) return;
    this.consultaTurnoEnCurso = true;
    this.estadoTurno.set('cargando');
    this.errorTurno.set('');
    this.caja
      .consultarTurno()
      .pipe(
        takeUntilDestroyed(this.destruir),
        finalize(() => (this.consultaTurnoEnCurso = false)),
      )
      .subscribe({
        next: (turno) => this.aplicarEstadoTurno(turno),
        error: (falla: unknown) => {
          this.estadoTurno.set('error');
          this.errorTurno.set(leerError(falla).mensaje);
        },
      });
  }

  protected buscar(evento: Event): void {
    evento.preventDefault();
    if (this.estadoTurno() !== 'abierto') return;
    this.consultas.next(this.texto.value.trim());
  }

  protected agregar(evento: Event, producto: ProductoParaVenta, cantidad: number): void {
    evento.preventDefault();
    const enCarrito = this.carrito().find((linea) => linea.producto.id === producto.id);
    this.guardarCantidad(producto, cantidad, enCarrito?.cantidad ?? 0);
  }

  protected actualizar(evento: Event, linea: LineaCarrito, cantidad: number): void {
    evento.preventDefault();
    const busqueda = this.busqueda();
    const actualizado =
      busqueda.estado === 'lista'
        ? busqueda.productos.find(({ id }) => id === linea.producto.id)
        : undefined;
    this.guardarCantidad(actualizado ?? linea.producto, cantidad);
  }

  protected quitar(id: number): void {
    this.carrito.update((lineas) => lineas.filter(({ producto }) => producto.id !== id));
    this.errorCarrito.set('');
    this.limpiarDatosRecetaSiNoSeRequiere();
  }

  protected cambiarAfiliacion(evento: Event): void {
    const afiliado = (evento.target as HTMLInputElement).checked;
    this.clienteAfiliado.set(afiliado);
    if (!afiliado) {
      this.numeroTarjeta.setValue('');
    }
  }

  protected confirmar(): void {
    if (this.estadoTurno() !== 'abierto' || this.confirmando() || !this.carrito().length) {
      return;
    }
    const recetaRequerida = this.requiereReceta();
    const clienteAfiliado = this.clienteAfiliado();
    const numeroTarjeta = this.numeroTarjeta.value.trim();
    const numeroColegiado = this.numeroColegiado.value.trim();
    const nombrePaciente = this.nombrePaciente.value.trim();
    if (clienteAfiliado && !numeroTarjeta) {
      this.errorCarrito.set('Escribe el número de tarjeta.');
      return;
    }
    if (recetaRequerida && !numeroColegiado) {
      this.errorCarrito.set('Escribe el número de colegiado.');
      return;
    }
    if (recetaRequerida && !nombrePaciente) {
      this.errorCarrito.set('Escribe el nombre del paciente.');
      return;
    }
    const solicitud: SolicitudVenta = {
      lineas: this.carrito().map(({ producto, cantidad }) => ({
        productoId: producto.id,
        cantidad,
      })),
      clienteAfiliado,
    };
    if (clienteAfiliado) {
      solicitud.numeroTarjeta = numeroTarjeta;
    }
    if (recetaRequerida) {
      solicitud.numeroColegiado = numeroColegiado;
      solicitud.nombrePaciente = nombrePaciente;
    }
    this.enviarVenta(solicitud);
  }

  protected registrarTarjetaYContinuar(): void {
    const solicitud = this.solicitudTarjetaPendiente();
    if (!solicitud || this.confirmando()) {
      return;
    }
    this.solicitudTarjetaPendiente.set(null);
    this.enviarVenta({ ...solicitud, registrarTarjetaNueva: true });
  }

  protected cancelarRegistroTarjeta(): void {
    this.solicitudTarjetaPendiente.set(null);
    this.errorCarrito.set('No se registró la tarjeta ni se confirmó la venta.');
  }

  protected importeEnCentavos({ producto, cantidad }: LineaCarrito): number {
    return Math.round(producto.precio * 100) * cantidad;
  }

  private enviarVenta(solicitud: SolicitudVenta): void {
    this.registrada.set(null);
    this.errorCarrito.set('');
    this.confirmando.set(true);
    this.ventas
      .confirmar(solicitud)
      .pipe(
        takeUntilDestroyed(this.destruir),
        finalize(() => this.confirmando.set(false)),
      )
      .subscribe({
        next: (venta) => {
          this.solicitudTarjetaPendiente.set(null);
          this.carrito.set([]);
          this.clienteAfiliado.set(false);
          this.numeroTarjeta.setValue('');
          this.numeroColegiado.setValue('');
          this.nombrePaciente.setValue('');
          this.registrada.set(venta);
          this.consultas.next(this.texto.value.trim());
        },
        error: (falla: unknown) => {
          const error = leerError(falla);
          if (error.codigo === 'TARJETA_NO_REGISTRADA') {
            this.solicitudTarjetaPendiente.set(solicitud);
            this.confirmacionTarjeta().abrir();
            return;
          }
          if (error.codigo === 'TURNO_CERRADO') {
            this.aplicarEstadoTurno({
              fecha: this.turnoActual?.fecha ?? '',
              estado: 'CERRADO',
              totalVendido: null,
              efectivoDeclarado: null,
              diferencia: null,
              resultado: null,
            });
            this.errorCarrito.set('El turno está cerrado. No puedes registrar más ventas hoy.');
            return;
          }
          if (falla instanceof HttpErrorResponse && falla.status === 0) {
            this.errorCarrito.set(
              'Se perdió la conexión. Verifica si la venta se registró antes de volver a confirmar.',
            );
          } else {
            this.errorCarrito.set(Object.values(error.campos)[0] ?? error.mensaje);
          }
          if (error.codigo === 'EXISTENCIA_INSUFICIENTE' || error.codigo === 'LOTES_VENCIDOS') {
            this.consultas.next(this.texto.value.trim());
          }
        },
      });
  }

  private aplicarEstadoTurno(turno: DatosTurno): void {
    this.turnoActual = turno;
    this.estadoTurno.set(turno.estado === 'CERRADO' ? 'cerrado' : 'abierto');
    if (turno.estado === 'CERRADO') {
      this.carrito.set([]);
      this.clienteAfiliado.set(false);
      this.numeroTarjeta.setValue('');
      this.numeroColegiado.setValue('');
      this.nombrePaciente.setValue('');
      this.errorCarrito.set('');
      return;
    }
    this.consultas.next(this.texto.value.trim());
  }

  private guardarCantidad(producto: ProductoParaVenta, cantidad: number, previa = 0): void {
    if (!Number.isSafeInteger(cantidad) || cantidad < 1) {
      this.errorCarrito.set('Escribe un número entero mayor que cero.');
      return;
    }
    const nuevaCantidad = previa + cantidad;
    if (nuevaCantidad > producto.existencia) {
      this.errorCarrito.set(
        `${producto.nombre}: solo hay ${producto.existencia} unidades disponibles.`,
      );
      return;
    }
    const nuevaLinea = { producto, cantidad: nuevaCantidad };
    this.carrito.update((lineas) =>
      lineas.some((linea) => linea.producto.id === producto.id)
        ? lineas.map((linea) => (linea.producto.id === producto.id ? nuevaLinea : linea))
        : [...lineas, nuevaLinea],
    );
    this.errorCarrito.set('');
  }

  private limpiarDatosRecetaSiNoSeRequiere(): void {
    if (!this.requiereReceta()) {
      this.numeroColegiado.setValue('');
      this.nombrePaciente.setValue('');
    }
  }
}
