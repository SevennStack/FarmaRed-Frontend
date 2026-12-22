import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

/** Menú, encabezado y área de contenido de las pantallas internas. */
@Component({
  selector: 'app-estructura',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './estructura.html',
  styleUrl: './estructura.css',
})
export class Estructura {
  protected readonly opciones = [
    { texto: 'Inicio', ruta: '/' },
    { texto: 'Guía visual', ruta: '/guia-visual' },
  ];
  /** Solo cuenta en pantallas angostas; en las anchas el menú siempre se ve. */
  protected readonly menuAbierto = signal(false);
}
