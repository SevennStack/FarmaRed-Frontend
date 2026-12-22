import { Component } from '@angular/core';

/**
 * Panel oscuro con un dibujo sobre el estante y sus datos debajo.
 *
 *     <app-vitrina><app-ilustracion dibujo="caja" /><h2>Paracetamol</h2></app-vitrina>
 */
@Component({
  selector: 'app-vitrina',
  template: `
    <div class="estante">
      <img src="ilustraciones/estantes.svg" alt="" />
      <ng-content select="app-ilustracion" />
    </div>
    <div class="datos"><ng-content /></div>
  `,
  styles: `
    :host {
      display: block;
      overflow: hidden;
      color: #fff;
      background: var(--petroleo-oscuro);
      border: 1px solid #2f7a74;
      border-radius: var(--redondeo-panel);
      --borde: #2f7a74;
      --titulos: #fff;
    }
    .estante {
      position: relative;
      display: flex;
      align-items: end;
      justify-content: center;
      gap: 0.5rem;
      height: 14.5rem;
      border-bottom: 0.875rem solid var(--menta);
    }
    img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      opacity: 0.3;
    }
    .estante ::ng-deep app-ilustracion {
      position: relative;
    }
    .datos {
      display: grid;
      gap: 0.75rem;
      padding: 1.25rem 1.75rem 1.75rem;
    }
  `,
})
export class Vitrina {}
