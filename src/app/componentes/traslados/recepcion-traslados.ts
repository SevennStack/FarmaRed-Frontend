import { TitleCasePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { leerError } from '../../servicios/error-api';
import { Traslado, TrasladosService } from '../../servicios/traslados.service';
import { Aviso } from '../comunes/aviso';
import { Confirmacion } from '../comunes/confirmacion';
import { Paginacion } from '../comunes/paginacion';

@Component({
  selector: 'app-recepcion-traslados',
  imports: [Aviso, Confirmacion, Paginacion, RouterLink, TitleCasePipe],
  templateUrl: './recepcion-traslados.html',
})
export class RecepcionTraslados {
  private readonly servicio = inject(TrasladosService);
  private consulta?: Subscription;

  protected readonly aviso = signal('');
  protected readonly error = signal('');
  protected readonly traslados = signal<Traslado[]>([]);
  protected readonly paginaActual = signal(0);
  protected readonly totalPaginas = signal(0);
  /** Vacio mientras llega la primera respuesta. */
  protected readonly total = signal<number | null>(null);
  protected readonly tamanioPagina = 10;
  /** El que se muestra en la confirmacion */
  protected readonly elegido = signal<Traslado | null>(null);
  /** Id del traslado que se esta recibiendo */
  protected readonly recibiendo = signal<number | null>(null);

  constructor() {
    this.cargar();
  }

  protected unidades({ cantidad, producto }: Traslado): string {
    return `${cantidad} ${cantidad === 1 ? 'unidad' : 'unidades'} de ${producto}`;
  }

  protected cargar(pagina = 0): void {
    this.consulta?.unsubscribe();
    this.consulta = this.servicio.consultarRecepciones(pagina, this.tamanioPagina).subscribe({
      next: (resultado) => {
        // La última página desaparece al recibir su unico traslado
        if (!resultado.contenido.length && pagina > 0) {
          this.cargar(Math.max(Math.min(pagina, resultado.totalPaginas) - 1, 0));
          return;
        }
        this.traslados.set(resultado.contenido);
        this.paginaActual.set(resultado.pagina);
        this.totalPaginas.set(resultado.totalPaginas);
        this.total.set(resultado.totalElementos);
      },
      error: (falla) => this.error.set(leerError(falla).mensaje),
    });
  }

  protected recibir({ id }: Traslado): void {
    if (this.recibiendo() !== null) {
      return;
    }
    this.aviso.set('');
    this.error.set('');
    this.recibiendo.set(id);
    this.servicio.recibir(id).subscribe({
      next: (recibido) => {
        this.recibiendo.set(null);
        this.aviso.set(
          `Entraron ${this.unidades(recibido)} al inventario de tu sucursal, desde ${recibido.origen}.`,
        );
        this.quitar(id);
      },
      error: (falla) => {
        const { codigo, mensaje } = leerError(falla);
        this.recibiendo.set(null);
        this.error.set(mensaje);
        // Con los demás errores sigue enviado y se puede volver a intentar
        if (codigo === 'ESTADO_TRASLADO_INVALIDO') {
          this.quitar(id);
        }
      },
    });
  }

  /** El traslado ya no espera recepcion: deja de ofrecerlo y actualiza la lista. */
  private quitar(id: number): void {
    this.traslados.update((lista) => lista.filter((traslado) => traslado.id !== id));
    this.cargar(this.paginaActual());
  }
}
