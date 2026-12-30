import { Component, computed, input } from '@angular/core';

import { opcionesDe } from '../../opciones';
import { Rol } from '../../servicios/autenticacion.service';

/** Las opciones del menú que abre un rol. */
@Component({
  selector: 'app-permisos',
  template: `
    <strong>Puede usar</strong>
    <p>{{ opciones() }}</p>
  `,
})
export class Permisos {
  readonly rol = input.required<Rol>();

  protected readonly opciones = computed(() =>
    opcionesDe(this.rol())
      .map((opcion) => opcion.texto)
      .join(', '),
  );
}
