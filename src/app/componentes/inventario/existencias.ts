import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize, forkJoin } from 'rxjs';

import { Aviso } from '../comunes/aviso';
import { leerError } from '../../servicios/error-api';
import { LotesService, Existencia } from '../../servicios/lotes.service';
import { ProductosService, Producto } from '../../servicios/productos.service';
import { SucursalesService, Sucursal } from '../../servicios/sucursales.service';

@Component({
  selector: 'app-existencias',
  imports: [Aviso, DecimalPipe, FormsModule],
  templateUrl: './existencias.html',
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
    this.error.set('');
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
}
