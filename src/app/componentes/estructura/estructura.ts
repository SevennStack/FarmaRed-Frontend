import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { NOMBRES_DE_ROL, opcionesDe } from '../../opciones';
import { AutenticacionService } from '../../servicios/autenticacion.service';

/** Menú, encabezado y área de contenido de las pantallas internas. */
@Component({
  selector: 'app-estructura',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './estructura.html',
  styleUrl: './estructura.css',
})
export class Estructura {
  protected readonly sesion = inject(AutenticacionService).sesion;
  protected readonly nombresDeRol = NOMBRES_DE_ROL;
  protected readonly opciones = computed(() => [
    { texto: 'Inicio', ruta: '/' },
    ...opcionesDe(this.sesion()?.rol),
  ]);
  /** Solo cuenta en pantallas angostas; en las anchas el menú siempre se ve. */
  protected readonly menuAbierto = signal(false);
}
