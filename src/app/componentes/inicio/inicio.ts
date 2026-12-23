import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { NOMBRES_DE_ROL, TONOS_DE_ROL, opcionesDe } from '../../opciones';
import { AutenticacionService } from '../../servicios/autenticacion.service';
import { Ilustracion } from '../comunes/ilustracion';
import { Vitrina } from '../comunes/vitrina';

/** Primera pantalla después de iniciar sesión: lo que puede hacer el usuario. */
@Component({
  selector: 'app-inicio',
  imports: [Ilustracion, RouterLink, Vitrina],
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
})
export class Inicio {
  protected readonly sesion = inject(AutenticacionService).sesion;
  protected readonly nombresDeRol = NOMBRES_DE_ROL;
  protected readonly tonosDeRol = TONOS_DE_ROL;
  protected readonly opciones = computed(() => opcionesDe(this.sesion()?.rol));
  /** Con pocas opciones, los dibujos se ven más grandes. */
  protected readonly escala = computed(() => Math.max(1, 2.6 - this.opciones().length * 0.35));

  protected readonly esAdministrador = this.sesion()?.rol === 'ADMINISTRADOR_GENERAL';
}
