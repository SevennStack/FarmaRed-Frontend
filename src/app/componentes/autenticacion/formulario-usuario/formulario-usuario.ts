import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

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

  /** Vacío al registrar. */
  protected readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id')) || null;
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
    if (this.id) {
      this.cargar(this.id);
    }
  }

  private cargar(id: number): void {
    // Al modificar, la contraseña vacía conserva la actual
    this.formulario.controls.contrasena.setValidators(Validators.minLength(8));
    this.usuarios.consultar().subscribe({
      next: (usuarios) => {
        const usuario = usuarios.find((u) => u.id === id);
        if (usuario) {
          this.formulario.patchValue(usuario);
        } else {
          this.error.set('El usuario no existe.');
        }
      },
      error: (falla) => this.error.set(leerError(falla).mensaje),
    });
  }

  protected guardar(): void {
    const valores = this.formulario.getRawValue();
    const datos = { ...valores, rol: valores.rol as Rol };
    const nombre = datos.nombreCompleto.trim();
    if (this.id) {
      const id = this.id;
      const aviso = `Se guardaron los cambios de ${nombre}.`;
      this.enviar(() => this.usuarios.modificar(id, datos), '/usuarios', aviso);
    } else {
      this.enviar(() => this.usuarios.registrar(datos), '/usuarios', `Se registró a ${nombre}.`);
    }
  }
}
