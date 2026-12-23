import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { NOMBRES_DE_ROL, TONOS_DE_ROL } from '../../../opciones';
import { Rol } from '../../../servicios/autenticacion.service';
import { leerError } from '../../../servicios/error-api';
import { Sucursal, SucursalesService } from '../../../servicios/sucursales.service';
import { UsuariosService } from '../../../servicios/usuarios.service';
import { Aviso } from '../../comunes/aviso';
import { Campo } from '../../comunes/campo';
import { datosDe, obligatorio } from '../../comunes/formularios';
import { Ilustracion } from '../../comunes/ilustracion';
import { PantallaFormulario } from '../../comunes/pantalla-formulario';
import { Vitrina } from '../../comunes/vitrina';
import { Permisos } from '../permisos';

@Component({
  selector: 'app-formulario-usuario',
  imports: [Aviso, Campo, Ilustracion, Permisos, ReactiveFormsModule, RouterLink, Vitrina],
  templateUrl: './formulario-usuario.html',
})
export class FormularioUsuario extends PantallaFormulario {
  private readonly usuarios = inject(UsuariosService);

  protected readonly nombresDeRol = NOMBRES_DE_ROL;
  protected readonly tonosDeRol = TONOS_DE_ROL;
  protected readonly roles = Object.entries(NOMBRES_DE_ROL);
  protected readonly sucursales = signal<Sucursal[]>([]);
  protected readonly formulario = inject(NonNullableFormBuilder).group({
    nombreCompleto: ['', [obligatorio, Validators.maxLength(120)]],
    nombreUsuario: ['', [obligatorio, Validators.maxLength(50)]],
    contrasena: ['', [obligatorio, Validators.minLength(8)]],
    rol: ['' as Rol | '', obligatorio],
    sucursalId: [null as number | null, Validators.required],
  });
  protected readonly vista = datosDe(this.formulario);
  protected readonly sucursalElegida = computed(() => {
    const { rol, sucursalId } = this.vista();
    if (rol === 'ADMINISTRADOR_GENERAL') {
      return 'Ninguna';
    }
    return this.sucursales().find((s) => s.id === sucursalId)?.nombre ?? 'Pendiente';
  });

  constructor() {
    super();
    inject(SucursalesService)
      .consultar()
      .subscribe({
        next: (sucursales) => this.sucursales.set(sucursales),
        error: (falla) => this.error.set(leerError(falla).mensaje),
      });
    // El administrador general no lleva sucursal: el campo se oculta y no se envía
    this.formulario.controls.rol.valueChanges.subscribe((rol) => {
      const { sucursalId } = this.formulario.controls;
      if (rol === 'ADMINISTRADOR_GENERAL') {
        sucursalId.reset();
        sucursalId.disable();
      } else {
        sucursalId.enable();
      }
    });
  }

  protected guardar(): void {
    const datos = this.formulario.getRawValue();
    this.enviar(
      () => this.usuarios.registrar({ ...datos, rol: datos.rol as Rol }),
      '/usuarios',
      `Se registró a ${datos.nombreCompleto.trim()}.`,
    );
  }
}
