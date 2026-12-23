import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Ilustracion } from './ilustracion';
import { Vitrina } from './vitrina';

@Component({
  selector: 'app-sin-permiso',
  imports: [Ilustracion, RouterLink, Vitrina],
  template: `<div class="pagina">
    <div class="titulo">
      <h1>No tienes permiso para abrir esta pantalla</h1>
    </div>
    <app-vitrina>
      <app-ilustracion dibujo="alerta" tono="coral" [escala]="1.5" />
      <p>Tu rol no la incluye. Si la necesitas, pídesela al administrador general.</p>
      <div class="acciones"><a class="boton boton-claro" routerLink="/">Volver al inicio</a></div>
    </app-vitrina>
  </div>`,
})
export class SinPermiso {}
