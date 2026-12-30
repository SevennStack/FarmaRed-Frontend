import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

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
  private readonly autenticacion = inject(AutenticacionService);
  private readonly router = inject(Router);

  protected readonly sesion = this.autenticacion.sesion;
  protected readonly nombresDeRol = NOMBRES_DE_ROL;
  protected readonly opciones = computed(() => [
    { texto: 'Inicio', ruta: '/' },
    ...opcionesDe(this.sesion()?.rol),
  ]);
  /** Solo cuenta en pantallas angostas; en las anchas el menú siempre se ve. */
  protected readonly menuAbierto = signal(false);

  protected cerrarSesion(): void {
    this.autenticacion.cerrar().subscribe(() => this.router.navigateByUrl('/inicio-sesion'));
  }
}
