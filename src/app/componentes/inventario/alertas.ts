import { Component } from '@angular/core';

import { AlertasLotes } from './alertas-lotes';
import { AlertasProductos } from './alertas-productos';

/** Alertas de la sucursal del gerente. Cada tipo de alerta es una sección. */
@Component({
  selector: 'app-alertas',
  imports: [AlertasLotes, AlertasProductos],
  template: `<div class="pagina">
    <div class="titulo">
      <h1>Alertas</h1>
    </div>
    <app-alertas-productos />
    <app-alertas-lotes />
  </div>`,
})
export class Alertas {}
