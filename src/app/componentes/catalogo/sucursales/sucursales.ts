import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';

import { NOMBRES_DE_ROL } from '../../../opciones';
import { leerError } from '../../../servicios/error-api';
import { Sucursal, SucursalesService } from '../../../servicios/sucursales.service';
import { UsuariosService } from '../../../servicios/usuarios.service';
import { Aviso } from '../../comunes/aviso';
import { avisoDeNavegacion } from '../../comunes/aviso-de-navegacion';
import { Detalle } from '../../comunes/detalle';
import { Ilustracion } from '../../comunes/ilustracion';
import { Vitrina } from '../../comunes/vitrina';

@Component({
  selector: 'app-sucursales',
  imports: [Aviso, Detalle, Ilustracion, RouterLink, Vitrina],
  templateUrl: './sucursales.html',
})
export class Sucursales {
  private readonly detalle = viewChild(Detalle);

  protected readonly aviso = signal(avisoDeNavegacion());
  protected readonly error = signal('');
  /** Vacío mientras llega la respuesta. */
  protected readonly sucursales = signal<Sucursal[] | null>(null);
  private readonly idElegida = signal<number | null>(null);
  protected readonly elegida = computed(() => {
    const lista = this.sucursales() ?? [];
    return lista.find((sucursal) => sucursal.id === this.idElegida()) ?? lista[0];
  });
  protected readonly nombresDeRol = NOMBRES_DE_ROL;
  // Si no se puede consultar, la sucursal se muestra sin su personal
  private readonly usuarios = toSignal(
    inject(UsuariosService)
      .consultar()
      .pipe(catchError(() => of([]))),
    { initialValue: [] },
  );
  protected readonly personal = computed(() =>
    this.usuarios().filter((u) => u.activo && u.sucursalId === this.elegida()?.id),
  );

  constructor() {
    inject(SucursalesService)
      .consultar()
      .subscribe({
        next: (sucursales) => this.sucursales.set(sucursales),
        error: (falla) => this.error.set(leerError(falla).mensaje),
      });
  }

  protected elegir(sucursal: Sucursal): void {
    this.idElegida.set(sucursal.id);
    this.detalle()?.abrir();
  }
}
