import { Component, inject, signal } from '@angular/core';

import { leerError } from '../../servicios/error-api';
import { AlertaProducto, ProductosService } from '../../servicios/productos.service';
import { Aviso } from '../comunes/aviso';

/** Productos con menos existencia que su mínimo en la sucursal del gerente. */
@Component({
  selector: 'app-alertas-productos',
  imports: [Aviso],
  templateUrl: './alertas-productos.html',
})
export class AlertasProductos {
  protected readonly error = signal('');
  /** Vacío mientras llega la respuesta. */
  protected readonly alertas = signal<AlertaProducto[] | null>(null);

  constructor() {
    inject(ProductosService)
      .consultarAlertas()
      .subscribe({
        next: (alertas) => this.alertas.set(alertas),
        error: (falla) => this.error.set(leerError(falla).mensaje),
      });
  }
}
