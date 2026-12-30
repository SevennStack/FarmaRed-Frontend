import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { Opcion } from '../../opciones';
import { Ilustracion } from './ilustracion';
import { Vitrina } from './vitrina';

/** Ocupa el lugar de las pantallas que todavía no se han hecho. */
@Component({
  selector: 'app-pendiente',
  imports: [Ilustracion, RouterLink, Vitrina],
  template: `<div class="pagina">
    <div class="titulo">
      <h1>{{ opcion.texto }}</h1>
    </div>
    <app-vitrina>
      <app-ilustracion [dibujo]="opcion.dibujo" [tono]="opcion.tono" [escala]="1.5" />
      <h2>Esta pantalla todavía no está lista</h2>
      <div class="acciones"><a class="boton boton-claro" routerLink="/">Volver al inicio</a></div>
    </app-vitrina>
  </div>`,
})
export class Pendiente {
  protected readonly opcion: Opcion = inject(ActivatedRoute).snapshot.data['opcion'];
}
