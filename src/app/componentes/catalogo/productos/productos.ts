import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EMPTY, catchError, debounceTime, of, startWith, switchMap } from 'rxjs';

import { leerError } from '../../../servicios/error-api';
import { Producto, ProductosService } from '../../../servicios/productos.service';
import { Aviso } from '../../comunes/aviso';
import { avisoDeNavegacion } from '../../comunes/aviso-de-navegacion';
import { Campo } from '../../comunes/campo';
import { Confirmacion } from '../../comunes/confirmacion';
import { Detalle } from '../../comunes/detalle';
import { Ilustracion } from '../../comunes/ilustracion';
import { Vitrina } from '../../comunes/vitrina';
import { dibujoDe, tonoDe } from '../dibujo-de-producto';

/** Espera a que el usuario deje de escribir antes de buscar. */
const PAUSA = 250;

@Component({
  selector: 'app-productos',
  imports: [
    Aviso,
    Campo,
    Confirmacion,
    DecimalPipe,
    Detalle,
    Ilustracion,
    ReactiveFormsModule,
    RouterLink,
    Vitrina,
  ],
  templateUrl: './productos.html',
})
export class Productos {
  private readonly servicio = inject(ProductosService);
  private readonly detalle = viewChild(Detalle);

  protected readonly dibujoDe = dibujoDe;
  protected readonly tonoDe = tonoDe;

  protected readonly aviso = signal(avisoDeNavegacion());
  protected readonly error = signal('');
  /** Vacío mientras llega la primera respuesta. */
  protected readonly productos = signal<Producto[] | null>(null);
  private readonly idElegido = signal<number | null>(null);
  /** El que se ve en el detalle: el primero mientras no se elija otro. */
  protected readonly elegido = computed(() => {
    const lista = this.productos() ?? [];
    return lista.find((producto) => producto.id === this.idElegido()) ?? lista[0];
  });
  protected readonly filtros = inject(NonNullableFormBuilder).group({
    texto: inject(ActivatedRoute).snapshot.queryParamMap.get('texto') ?? '',
    categoria: '',
  });
  protected readonly categorias = toSignal(
    this.servicio.consultarCategorias().pipe(catchError(() => of([]))),
    { initialValue: [] },
  );

  constructor() {
    this.filtros.valueChanges
      .pipe(
        debounceTime(PAUSA),
        startWith(null),
        switchMap(() => {
          const { texto, categoria } = this.filtros.getRawValue();
          return this.servicio.consultar(texto, categoria).pipe(
            catchError((falla) => {
              this.error.set(leerError(falla).mensaje);
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((productos) => {
        this.error.set('');
        this.productos.set(productos);
      });
  }

  protected elegir(producto: Producto): void {
    this.idElegido.set(producto.id);
    this.detalle()?.abrir();
  }

  protected darDeBaja(id: number): void {
    this.aviso.set('');
    this.error.set('');
    this.detalle()?.cerrar();
    this.servicio.darDeBaja(id).subscribe({
      next: (cambiado) => {
        this.productos.update((lista) =>
          (lista ?? []).map((p) => (p.id === cambiado.id ? cambiado : p)),
        );
        this.aviso.set(`Se dio de baja ${cambiado.nombre}.`);
      },
      error: (falla) => this.error.set(leerError(falla).mensaje),
    });
  }
}
