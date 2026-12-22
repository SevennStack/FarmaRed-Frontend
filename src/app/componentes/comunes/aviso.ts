import { Component, input } from '@angular/core';

/** Mensaje para el usuario. Los errores se anuncian de inmediato en los lectores de pantalla. */
@Component({
  selector: 'app-aviso',
  template: `<p [class]="tipo()" [attr.role]="tipo() === 'error' ? 'alert' : 'status'">
    <ng-content />
  </p>`,
  styles: `
    p {
      padding: 0.75rem 1rem;
      border-left: 0.375rem solid var(--verde);
      border-radius: var(--redondeo);
      background: var(--menta-claro);
    }
    .error {
      border-color: var(--coral);
      background: var(--coral-claro);
    }
  `,
})
export class Aviso {
  readonly tipo = input<'exito' | 'error'>('exito');
}
