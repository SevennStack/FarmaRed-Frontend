import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';

import { leerError } from '../../../servicios/error-api';
import { Proveedor, ProveedoresService } from '../../../servicios/proveedores.service';
import { Aviso } from '../../comunes/aviso';
import { avisoDeNavegacion } from '../../comunes/aviso-de-navegacion';
import { Detalle } from '../../comunes/detalle';
import { Ilustracion } from '../../comunes/ilustracion';
import { Vitrina } from '../../comunes/vitrina';

@Component({
  selector: 'app-proveedores',
  imports: [Aviso, Detalle, Ilustracion, RouterLink, Vitrina],
  templateUrl: './proveedores.html',
})
export class Proveedores {
  private readonly detalle = viewChild(Detalle);

  protected readonly aviso = signal(avisoDeNavegacion());
  protected readonly error = signal('');
  /** Vacío mientras llega la respuesta. */
  protected readonly proveedores = signal<Proveedor[] | null>(null);
  private readonly idElegido = signal<number | null>(null);
  protected readonly elegido = computed(() => {
    const lista = this.proveedores() ?? [];
    return lista.find((proveedor) => proveedor.id === this.idElegido()) ?? lista[0];
  });

  constructor() {
    inject(ProveedoresService)
      .consultar()
      .subscribe({
        next: (proveedores) => this.proveedores.set(proveedores),
        error: (falla) => this.error.set(leerError(falla).mensaje),
      });
  }

  protected elegir(proveedor: Proveedor): void {
    this.idElegido.set(proveedor.id);
    this.detalle()?.abrir();
  }
}
