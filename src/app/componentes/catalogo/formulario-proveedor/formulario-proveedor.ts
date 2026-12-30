import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { ProveedoresService } from '../../../servicios/proveedores.service';
import { Aviso } from '../../comunes/aviso';
import { Campo } from '../../comunes/campo';
import { datosDe, obligatorio } from '../../comunes/formularios';
import { Ilustracion } from '../../comunes/ilustracion';
import { PantallaFormulario } from '../../comunes/pantalla-formulario';
import { Vitrina } from '../../comunes/vitrina';

@Component({
  selector: 'app-formulario-proveedor',
  imports: [Aviso, Campo, Ilustracion, ReactiveFormsModule, RouterLink, Vitrina],
  templateUrl: './formulario-proveedor.html',
})
export class FormularioProveedor extends PantallaFormulario {
  private readonly proveedores = inject(ProveedoresService);

  protected readonly formulario = inject(NonNullableFormBuilder).group({
    nombre: ['', [obligatorio, Validators.maxLength(120)]],
    nit: ['', [obligatorio, Validators.maxLength(15)]],
    telefono: ['', [obligatorio, Validators.maxLength(20)]],
  });
  protected readonly vista = datosDe(this.formulario);

  protected guardar(): void {
    const datos = this.formulario.getRawValue();
    this.enviar(
      () => this.proveedores.registrar(datos),
      '/proveedores',
      `Se registró ${datos.nombre.trim()}.`,
    );
  }
}
