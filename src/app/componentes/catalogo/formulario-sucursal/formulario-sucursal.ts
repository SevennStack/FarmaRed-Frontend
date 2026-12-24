import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { SucursalesService } from '../../../servicios/sucursales.service';
import { Aviso } from '../../comunes/aviso';
import { Campo } from '../../comunes/campo';
import { datosDe, obligatorio } from '../../comunes/formularios';
import { Ilustracion } from '../../comunes/ilustracion';
import { PantallaFormulario } from '../../comunes/pantalla-formulario';
import { Vitrina } from '../../comunes/vitrina';

@Component({
  selector: 'app-formulario-sucursal',
  imports: [Aviso, Campo, Ilustracion, ReactiveFormsModule, RouterLink, Vitrina],
  templateUrl: './formulario-sucursal.html',
})
export class FormularioSucursal extends PantallaFormulario {
  private readonly sucursales = inject(SucursalesService);

  protected readonly formulario = inject(NonNullableFormBuilder).group({
    nombre: ['', [obligatorio, Validators.maxLength(80)]],
    direccion: ['', [obligatorio, Validators.maxLength(200)]],
  });
  protected readonly vista = datosDe(this.formulario);

  protected guardar(): void {
    const datos = this.formulario.getRawValue();
    this.enviar(
      () => this.sucursales.registrar(datos),
      '/sucursales',
      `Se registró la sucursal ${datos.nombre.trim()}.`,
    );
  }
}
