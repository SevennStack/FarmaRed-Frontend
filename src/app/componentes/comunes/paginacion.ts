import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-paginacion',
  template: `
    <nav class="paginacion" aria-label="Paginación">
      <p class="resumen">
        {{ inicio() }} - {{ fin() }} de {{ totalElementos() }}
        {{ totalElementos() === 1 ? 'registro' : 'registros' }}
      </p>
      <div class="controles">
        <button
          type="button"
          class="boton boton-secundario"
          [disabled]="pagina() === 0"
          (click)="cambiar.emit(pagina() - 1)"
        >
          Anterior
        </button>
        <span class="estado-pagina">Página {{ pagina() + 1 }} de {{ totalPaginas() }}</span>
        <button
          type="button"
          class="boton boton-secundario"
          [disabled]="pagina() + 1 >= totalPaginas()"
          (click)="cambiar.emit(pagina() + 1)"
        >
          Siguiente
        </button>
      </div>
    </nav>
  `,
  styles: `
    :host {
      display: block;
      margin-top: 1rem;
    }

    .paginacion {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      min-height: 2.75rem;
    }

    .resumen {
      margin: 0;
      color: var(--gris);
      font-size: 0.875rem;
      font-variant-numeric: tabular-nums;
    }

    .controles {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 0.75rem;
    }

    .estado-pagina {
      min-width: 6.5rem;
      color: var(--petroleo);
      font-size: 0.875rem;
      font-weight: 700;
      text-align: center;
      white-space: nowrap;
    }

    @media (max-width: 38rem) {
      .paginacion {
        align-items: stretch;
        flex-direction: column;
      }

      .controles {
        justify-content: space-between;
      }
    }
  `,
})
export class Paginacion {
  readonly pagina = input(0);
  readonly totalPaginas = input(0);
  readonly totalElementos = input(0);
  readonly tamanio = input(10);
  readonly cambiar = output<number>();

  protected inicio(): number {
    return this.totalElementos() === 0 ? 0 : this.pagina() * this.tamanio() + 1;
  }

  protected fin(): number {
    return Math.min((this.pagina() + 1) * this.tamanio(), this.totalElementos());
  }
}
