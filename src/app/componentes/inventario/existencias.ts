import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize, forkJoin } from 'rxjs';

import { Aviso } from '../comunes/aviso';
import { Campo } from '../comunes/campo';
import { leerError } from '../../servicios/error-api';
import { LotesService, Existencia } from '../../servicios/lotes.service';
import { ProductosService, Producto } from '../../servicios/productos.service';
import { SucursalesService, Sucursal } from '../../servicios/sucursales.service';

@Component({
  selector: 'app-existencias',
  imports: [Aviso, Campo, DecimalPipe, FormsModule],
  templateUrl: './existencias.html',
  styleUrl: './existencias.css',
})
export class Existencias {
  private readonly productosService = inject(ProductosService);
  private readonly sucursalesService = inject(SucursalesService);
  private readonly lotesService = inject(LotesService);

  protected readonly productos = signal<Producto[]>([]);
  protected readonly sucursales = signal<Sucursal[]>([]);
  protected readonly resultados = signal<Existencia[] | null>(null);
  protected readonly cargandoCatalogos = signal(true);
  protected readonly consultando = signal(false);
  protected readonly error = signal('');
  protected readonly expandidos = signal<Set<string>>(new Set());
  protected productoId: number | null = null;
  protected sucursalId: number | null = null;

  constructor() {
    forkJoin({
      productos: this.productosService.consultar(),
      sucursales: this.sucursalesService.consultar(),
    })
      .pipe(finalize(() => this.cargandoCatalogos.set(false)))
      .subscribe({
        next: ({ productos, sucursales }) => {
          this.productos.set(productos);
          this.sucursales.set(sucursales);
        },
        error: (falla: unknown) => this.error.set(leerError(falla).mensaje),
      });
  }

  protected cambiarFiltros(): void {
    this.resultados.set(null);
    this.expandidos.set(new Set());
    this.error.set('');
  }

  protected estaExpandido(existencia: Existencia): boolean {
    return this.expandidos().has(this.claveDe(existencia));
  }

  protected alternarDetalle(existencia: Existencia): void {
    const clave = this.claveDe(existencia);
    this.expandidos.update((actuales) => {
      const siguiente = new Set(actuales);
      if (siguiente.has(clave)) {
        siguiente.delete(clave);
      } else {
        siguiente.add(clave);
      }
      return siguiente;
    });
  }

  protected consultar(): void {
    if (
      this.consultando() ||
      this.cargandoCatalogos() ||
      (this.productoId === null && this.sucursalId === null)
    ) {
      return;
    }

    this.resultados.set(null);
    this.expandidos.set(new Set());
    this.error.set('');
    this.consultando.set(true);
    this.lotesService
      .consultarExistencias(this.productoId ?? undefined, this.sucursalId ?? undefined)
      .pipe(finalize(() => this.consultando.set(false)))
      .subscribe({
        next: (resultados) => this.resultados.set(resultados),
        error: (falla: unknown) => this.error.set(leerError(falla).mensaje),
      });
  }

  private claveDe(existencia: Existencia): string {
    return `${existencia.productoId}-${existencia.sucursalId}`;
  }
}
