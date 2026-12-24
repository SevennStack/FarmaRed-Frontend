import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, debounceTime, of } from 'rxjs';

import { leerError } from '../../servicios/error-api';
import { Lote, LotesService } from '../../servicios/lotes.service';
import { ProductosService } from '../../servicios/productos.service';
import { ProveedoresService } from '../../servicios/proveedores.service';
import { Aviso } from '../comunes/aviso';
import { Campo } from '../comunes/campo';
import { datosDe, obligatorio, con } from '../comunes/formularios';
import { Ilustracion } from '../comunes/ilustracion';
import { PantallaFormulario } from '../comunes/pantalla-formulario';
import { Paginacion } from '../comunes/paginacion';
import { Vitrina } from '../comunes/vitrina';

@Component({
  selector: 'app-registro-lote',
  imports: [
    Aviso,
    Campo,
    DecimalPipe,
    Ilustracion,
    Paginacion,
    ReactiveFormsModule,
    RouterLink,
    Vitrina,
  ],
  templateUrl: './registro-lote.html',
})
export class RegistroLote extends PantallaFormulario {
  private readonly lotes = inject(LotesService);
  private readonly productos = inject(ProductosService);
  private readonly proveedores = inject(ProveedoresService);
  protected readonly aviso = signal('');
  protected readonly lotesRegistrados = signal<Lote[] | null>(null);
  protected readonly paginaActual = signal(0);
  protected readonly totalPaginas = signal(0);
  protected readonly totalLotes = signal(0);
  protected readonly tamanioPagina = 10;
  protected readonly filasVacias = computed(() =>
    Array.from({
      length: Math.max(this.tamanioPagina - (this.lotesRegistrados()?.length ?? 0), 0),
    }),
  );

  protected readonly disponibles = toSignal(
    this.productos.consultar().pipe(
      catchError((falla) => {
        this.error.set(leerError(falla).mensaje);
        return of([]);
      }),
    ),
    { initialValue: [] },
  );
  protected readonly proveedoresDisponibles = toSignal(
    this.proveedores.consultar().pipe(catchError(() => of([]))),
    { initialValue: [] },
  );
  protected readonly formulario = inject(NonNullableFormBuilder).group({
    productoId: [0, [Validators.min(1)]],
    numero: ['', [obligatorio, Validators.maxLength(40)]],
    cantidad: ['', [obligatorio, con(/^[1-9]\d*$/, 'Escribe un número entero mayor que cero.')]],
    costo: [
      '',
      [obligatorio, con(/^(?=.*[1-9])\d{1,8}(\.\d{1,2})?$/, 'Escribe un costo mayor que cero.')],
    ],
    fechaVencimiento: ['', [obligatorio]],
    proveedorId: [0, [Validators.min(1)]],
  });
  protected readonly vista = datosDe(this.formulario);
  protected readonly filtros = inject(NonNullableFormBuilder).group({
    texto: '',
    proveedorId: 0,
  });

  constructor() {
    super();
    this.cargarLotes();
    this.filtros.valueChanges.pipe(debounceTime(250), takeUntilDestroyed()).subscribe(() => {
      this.cargarLotes(0);
    });
  }

  protected guardar(): void {
    this.aviso.set('');
    const valores = this.formulario.getRawValue();
    const datos = {
      ...valores,
      cantidad: Number(valores.cantidad),
      costo: Number(valores.costo),
    };
    this.enviar(
      () => this.lotes.registrar(datos),
      '/lotes',
      `Se registró el lote ${valores.numero.trim()}. La existencia aumentó en ${datos.cantidad}.`,
      (respuesta) => {
        const lote = respuesta as Lote;
        this.formulario.reset({
          productoId: 0,
          numero: '',
          cantidad: '',
          costo: '',
          fechaVencimiento: '',
          proveedorId: 0,
        });
        this.aviso.set(
          `Se registró el lote ${lote.numero}. La existencia de ${lote.producto} ahora es ${lote.existencia}.`,
        );
        this.enviando.set(false);
        this.cargarLotes(this.paginaActual());
      },
    );
  }

  protected cambiarPagina(pagina: number): void {
    if (pagina >= 0 && pagina < this.totalPaginas()) {
      this.cargarLotes(pagina);
    }
  }

  private cargarLotes(pagina = 0): void {
    const { texto, proveedorId } = this.filtros.getRawValue();
    this.lotes.consultar({ texto, proveedorId, pagina, tamanio: this.tamanioPagina }).subscribe({
      next: (resultado) => {
        this.lotesRegistrados.set(resultado.contenido);
        this.paginaActual.set(resultado.pagina);
        this.totalPaginas.set(resultado.totalPaginas);
        this.totalLotes.set(resultado.totalElementos);
      },
      error: (falla) => this.error.set(leerError(falla).mensaje),
    });
  }
}
