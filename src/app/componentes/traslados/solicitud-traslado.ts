import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, catchError, of } from 'rxjs';

import { AutenticacionService } from '../../servicios/autenticacion.service';
import { leerError } from '../../servicios/error-api';
import { ProductosService } from '../../servicios/productos.service';
import { SucursalesService } from '../../servicios/sucursales.service';
import { Traslado, TrasladosService } from '../../servicios/traslados.service';
import { Aviso } from '../comunes/aviso';
import { Campo } from '../comunes/campo';
import { con, datosDe, obligatorio } from '../comunes/formularios';
import { Ilustracion } from '../comunes/ilustracion';
import { PantallaFormulario } from '../comunes/pantalla-formulario';
import { Vitrina } from '../comunes/vitrina';

@Component({
  selector: 'app-solicitud-traslado',
  imports: [Aviso, Campo, Ilustracion, ReactiveFormsModule, RouterLink, Vitrina],
  templateUrl: './solicitud-traslado.html',
})
export class SolicitudTraslado extends PantallaFormulario {
  private readonly traslados = inject(TrasladosService);
  protected readonly aviso = signal('');
  /** El destino no se pide: es la sucursal del gerente. */
  protected readonly destino = inject(AutenticacionService).sesion()?.sucursal;

  protected readonly sucursales = this.listaDe(inject(SucursalesService).consultar());
  protected readonly productos = this.listaDe(inject(ProductosService).consultar());

  protected readonly formulario = inject(NonNullableFormBuilder).group({
    origenId: [0, [con(/^[1-9]/, 'Elige la sucursal de origen.')]],
    productoId: [0, [con(/^[1-9]/, 'Elige el producto.')]],
    cantidad: [
      '',
      [
        obligatorio,
        con(/^[1-9]\d*$/, 'Escribe un número entero mayor que cero.'),
        Validators.maxLength(9),
      ],
    ],
  });
  protected readonly vista = datosDe(this.formulario);
  protected readonly origen = computed(
    () => this.sucursales().find(({ id }) => id === this.vista().origenId)?.nombre,
  );
  protected readonly producto = computed(
    () => this.productos().find(({ id }) => id === this.vista().productoId)?.nombre,
  );

  protected guardar(): void {
    this.aviso.set('');
    const valores = this.formulario.getRawValue();
    this.enviar(
      () => this.traslados.solicitar({ ...valores, cantidad: Number(valores.cantidad) }),
      '/traslados',
      '',
      (respuesta) => {
        const { cantidad, producto, origen, destino } = respuesta as Traslado;
        this.formulario.reset();
        this.aviso.set(
          `El traslado quedó solicitado: ${cantidad} ${cantidad === 1 ? 'unidad' : 'unidades'} de ${producto}, de ${origen} a ${destino}.`,
        );
        this.enviando.set(false);
      },
    );
  }

  /** Si la consulta falla, muestra el mensaje y deja la lista vacía. */
  private listaDe<T>(consulta: Observable<T[]>) {
    return toSignal(
      consulta.pipe(
        catchError((falla) => {
          this.error.set(leerError(falla).mensaje);
          return of<T[]>([]);
        }),
      ),
      { initialValue: [] as T[] },
    );
  }
}
