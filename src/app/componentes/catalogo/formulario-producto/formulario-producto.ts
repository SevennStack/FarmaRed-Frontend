import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';

import { leerError } from '../../../servicios/error-api';
import { ProductosService } from '../../../servicios/productos.service';
import { Aviso } from '../../comunes/aviso';
import { Campo } from '../../comunes/campo';
import { con, datosDe, obligatorio } from '../../comunes/formularios';
import { Ilustracion } from '../../comunes/ilustracion';
import { PantallaFormulario } from '../../comunes/pantalla-formulario';
import { Vitrina } from '../../comunes/vitrina';
import { dibujoDe, tonoDe } from '../dibujo-de-producto';

@Component({
  selector: 'app-formulario-producto',
  imports: [Aviso, Campo, Ilustracion, ReactiveFormsModule, RouterLink, Vitrina],
  templateUrl: './formulario-producto.html',
})
export class FormularioProducto extends PantallaFormulario {
  private readonly productos = inject(ProductosService);

  /** Vacío al registrar. */
  protected readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id')) || null;
  /** Sugiere las categorías que ya se usan, para no escribirlas de dos formas. */
  protected readonly categorias = toSignal(
    this.productos.consultarCategorias().pipe(catchError(() => of([]))),
    { initialValue: [] },
  );
  // Aquí solo se revisa que los números estén bien escritos. Las reglas las comprueba la API
  protected readonly formulario = inject(NonNullableFormBuilder).group({
    codigo: ['', [obligatorio, Validators.maxLength(30)]],
    nombre: ['', [obligatorio, Validators.maxLength(120)]],
    presentacion: ['', [obligatorio, Validators.maxLength(80)]],
    precio: ['', [obligatorio, con(/^-?\d{1,8}(\.\d{1,2})?$/, 'Escribe un número, como 25.00.')]],
    categoria: ['', [obligatorio, Validators.maxLength(60)]],
    requiereReceta: [false],
    existenciaMinima: ['0', [obligatorio, con(/^-?\d{1,6}$/, 'Escribe un número entero.')]],
  });
  protected readonly vista = datosDe(this.formulario);
  protected readonly dibujoDe = dibujoDe;
  protected readonly tonoDe = tonoDe;

  constructor() {
    super();
    if (this.id) {
      this.cargar(this.id);
    }
  }

  private cargar(id: number): void {
    this.productos.consultar().subscribe({
      next: (productos) => {
        const producto = productos.find((p) => p.id === id);
        if (producto) {
          this.formulario.patchValue({
            ...producto,
            precio: producto.precio.toFixed(2),
            existenciaMinima: String(producto.existenciaMinima),
          });
        } else {
          this.error.set('El producto no existe.');
        }
      },
      error: (falla) => this.error.set(leerError(falla).mensaje),
    });
  }

  protected guardar(): void {
    const valores = this.formulario.getRawValue();
    const datos = {
      ...valores,
      precio: Number(valores.precio),
      existenciaMinima: Number(valores.existenciaMinima),
    };
    const nombre = datos.nombre.trim();
    if (this.id) {
      const id = this.id;
      const aviso = `Se guardaron los cambios de ${nombre}.`;
      this.enviar(() => this.productos.modificar(id, datos), '/productos', aviso);
    } else {
      this.enviar(() => this.productos.registrar(datos), '/productos', `Se registró ${nombre}.`);
    }
  }
}
