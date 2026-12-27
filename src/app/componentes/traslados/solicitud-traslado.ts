import { TitleCasePipe } from '@angular/common';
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
import { Paginacion } from '../comunes/paginacion';
import { Vitrina } from '../comunes/vitrina';

@Component({
  selector: 'app-solicitud-traslado',
  imports: [
    Aviso,
    Campo,
    Ilustracion,
    Paginacion,
    ReactiveFormsModule,
    RouterLink,
    TitleCasePipe,
    Vitrina,
  ],
  templateUrl: './solicitud-traslado.html',
})
export class SolicitudTraslado extends PantallaFormulario {
  private readonly traslados = inject(TrasladosService);
  protected readonly aviso = signal('');
  protected readonly misSolicitudes = signal<Traslado[]>([]);
  protected readonly errorSolicitudes = signal('');
  protected readonly paginaSolicitudes = signal(0);
  protected readonly totalPaginasSolicitudes = signal(0);
  protected readonly totalSolicitudes = signal<number | null>(null);
  protected readonly tamanioPaginaSolicitudes = 10;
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

  constructor() {
    super();
    this.cargarMisSolicitudes();
  }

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
        this.cargarMisSolicitudes();
      },
    );
  }

  protected cargarMisSolicitudes(pagina = 0): void {
    this.errorSolicitudes.set('');
    this.traslados
      .consultarMisSolicitudes(pagina, this.tamanioPaginaSolicitudes)
      .subscribe({
        next: (respuesta) => {
          if (!respuesta.contenido.length && pagina > 0) {
            this.cargarMisSolicitudes(Math.max(Math.min(pagina, respuesta.totalPaginas) - 1, 0));
            return;
          }
          this.misSolicitudes.set(respuesta.contenido);
          this.paginaSolicitudes.set(respuesta.pagina);
          this.totalPaginasSolicitudes.set(respuesta.totalPaginas);
          this.totalSolicitudes.set(respuesta.totalElementos);
        },
        error: (falla) => this.errorSolicitudes.set(leerError(falla).mensaje),
      });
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
