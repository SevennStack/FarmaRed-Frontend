import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';

import { NOMBRES_DE_ROL, TONOS_DE_ROL } from '../../../opciones';
import { leerError } from '../../../servicios/error-api';
import { Usuario, UsuariosService } from '../../../servicios/usuarios.service';
import { Aviso } from '../../comunes/aviso';
import { avisoDeNavegacion } from '../../comunes/aviso-de-navegacion';
import { Confirmacion } from '../../comunes/confirmacion';
import { Detalle } from '../../comunes/detalle';
import { Ilustracion } from '../../comunes/ilustracion';
import { Vitrina } from '../../comunes/vitrina';
import { Permisos } from '../permisos';

@Component({
  selector: 'app-usuarios',
  imports: [Aviso, Confirmacion, Detalle, Ilustracion, Permisos, RouterLink, Vitrina],
  templateUrl: './usuarios.html',
})
export class Usuarios {
  private readonly servicio = inject(UsuariosService);
  private readonly detalle = viewChild(Detalle);

  protected readonly nombresDeRol = NOMBRES_DE_ROL;
  protected readonly tonosDeRol = TONOS_DE_ROL;
  protected readonly aviso = signal(avisoDeNavegacion());
  protected readonly error = signal('');
  protected readonly usuarios = signal<Usuario[]>([]);
  private readonly idElegido = signal<number | null>(null);
  /** El que se ve en el detalle: el primero mientras no se elija otro. */
  protected readonly elegido = computed(
    () => this.usuarios().find((u) => u.id === this.idElegido()) ?? this.usuarios()[0],
  );

  constructor() {
    this.servicio.consultar().subscribe({
      next: (usuarios) => this.usuarios.set(usuarios),
      error: (falla) => this.error.set(leerError(falla).mensaje),
    });
  }

  protected elegir(usuario: Usuario): void {
    this.idElegido.set(usuario.id);
    this.detalle()?.abrir();
  }

  protected desactivar(id: number): void {
    this.aviso.set('');
    this.error.set('');
    this.detalle()?.cerrar();
    this.servicio.desactivar(id).subscribe({
      next: (cambiado) => {
        this.usuarios.update((lista) => lista.map((u) => (u.id === cambiado.id ? cambiado : u)));
        this.aviso.set(`Se desactivó a ${cambiado.nombreCompleto}.`);
      },
      error: (falla) => this.error.set(leerError(falla).mensaje),
    });
  }
}
