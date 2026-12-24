import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { NOMBRES_DE_ROL, TONOS_DE_ROL, opcionesDe } from '../../opciones';
import { AutenticacionService } from '../../servicios/autenticacion.service';
import { leerError } from '../../servicios/error-api';
import { Resumen, ResumenService } from '../../servicios/resumen.service';
import { Aviso } from '../comunes/aviso';
import { Ilustracion } from '../comunes/ilustracion';
import { Vitrina } from '../comunes/vitrina';

/** Primera pantalla después de iniciar sesión: lo que puede hacer el usuario. */
@Component({
  selector: 'app-inicio',
  imports: [Aviso, Ilustracion, RouterLink, Vitrina],
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
})
export class Inicio {
  private readonly router = inject(Router);

  protected readonly sesion = inject(AutenticacionService).sesion;
  protected readonly nombresDeRol = NOMBRES_DE_ROL;
  protected readonly tonosDeRol = TONOS_DE_ROL;
  protected readonly opciones = computed(() => opcionesDe(this.sesion()?.rol));
  /** Con pocas opciones, los dibujos se ven más grandes. */
  protected readonly escala = computed(() => Math.max(1, 2.6 - this.opciones().length * 0.35));

  protected readonly esAdministrador = this.sesion()?.rol === 'ADMINISTRADOR_GENERAL';
  protected readonly resumen = signal<Resumen | null>(null);
  protected readonly error = signal('');

  constructor() {
    if (this.esAdministrador) {
      inject(ResumenService)
        .consultar()
        .subscribe({
          next: (resumen) => this.resumen.set(resumen),
          error: (falla) => this.error.set(leerError(falla).mensaje),
        });
    }
  }

  protected buscar(evento: Event, texto: string): void {
    evento.preventDefault();
    this.router.navigate(['/productos'], { queryParams: { texto: texto.trim() || null } });
  }
}
