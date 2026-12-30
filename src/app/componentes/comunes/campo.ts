import { Component, ElementRef, afterRenderEffect, inject, input } from '@angular/core';

/**
 * Etiqueta, ayuda y error de un campo. El control va adentro y su id es el mismo que `para`.
 *
 *     <app-campo para="nombre" etiqueta="Nombre" [error]="..."><input id="nombre" /></app-campo>
 */
@Component({
  selector: 'app-campo',
  template: `
    <label [for]="para()">{{ etiqueta() }}</label>
    <ng-content />
    @if (error()) {
      <p class="error" [id]="para() + '-nota'">{{ error() }}</p>
    } @else if (ayuda()) {
      <p class="ayuda" [id]="para() + '-nota'">{{ ayuda() }}</p>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: 0.375rem;
      align-content: start;
    }
    label {
      font-weight: 700;
    }
    .ayuda,
    .error {
      font-size: 0.875rem;
    }
    .ayuda {
      color: var(--gris);
    }
    .error {
      color: var(--coral-texto);
      font-weight: 700;
    }
  `,
})
export class Campo {
  readonly para = input.required<string>();
  readonly etiqueta = input.required<string>();
  readonly ayuda = input('');
  readonly error = input('');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    // Relaciona el control con su error, para los lectores de pantalla
    afterRenderEffect(() => {
      const control = this.host.querySelector('input, select, textarea');
      control?.setAttribute('aria-invalid', String(!!this.error()));
      if (this.error() || this.ayuda()) {
        control?.setAttribute('aria-describedby', `${this.para()}-nota`);
      } else {
        control?.removeAttribute('aria-describedby');
      }
    });
  }
}
