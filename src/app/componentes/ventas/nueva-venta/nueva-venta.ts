import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Subject, catchError, map, of, startWith, switchMap } from 'rxjs';

import { leerError } from '../../../servicios/error-api';
import { ProductoParaVenta, VentasService } from '../../../servicios/ventas.service';
import { Aviso } from '../../comunes/aviso';
import { Campo } from '../../comunes/campo';

type LineaCarrito = { producto: ProductoParaVenta; cantidad: number };

type Busqueda =
  | { estado: 'cargando' }
  | { estado: 'lista'; productos: ProductoParaVenta[] }
  | { estado: 'error'; mensaje: string };

@Component({
  selector: 'app-nueva-venta',
  imports: [Aviso, Campo, DecimalPipe, ReactiveFormsModule],
  templateUrl: './nueva-venta.html',
  styleUrl: './nueva-venta.css',
})
export class NuevaVenta {
  private readonly ventas = inject(VentasService);
  private readonly consultas = new Subject<string>();

  protected readonly texto = new FormControl('', { nonNullable: true });
  protected readonly carrito = signal<LineaCarrito[]>([]);
  protected readonly errorCarrito = signal('');
  protected readonly subtotal = computed(
    () =>
      this.carrito().reduce((centavos, linea) => centavos + this.importeEnCentavos(linea), 0) / 100,
  );
  protected readonly busqueda = toSignal(
    this.consultas.pipe(
      startWith(''),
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
    { requireSync: true },
  );

  protected buscar(evento: Event): void {
    evento.preventDefault();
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
  }

  protected importeEnCentavos({ producto, cantidad }: LineaCarrito): number {
    return Math.round(producto.precio * 100) * cantidad;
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
}
