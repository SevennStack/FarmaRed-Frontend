import { Component, inject, signal } from '@angular/core';

import { EstadoService } from '../../servicios/estado.service';

/** Pantalla inicial provisional: muestra si la API responde. */
@Component({
  selector: 'app-inicio',
  templateUrl: './inicio.html',
})
export class Inicio {
  protected readonly mensaje = signal('Comprobando la conexión con la API...');

  constructor() {
    inject(EstadoService)
      .consultar()
      .subscribe({
        next: () => this.mensaje.set('La API responde correctamente.'),
        error: () => this.mensaje.set('No se pudo conectar con la API.'),
      });
  }
}
