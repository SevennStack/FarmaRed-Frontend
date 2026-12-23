import { Component, ElementRef, signal, viewChild } from '@angular/core';

/**
 * Detalle de lo que se elige en una lista. En pantallas anchas va al lado de la lista; en las
 * angostas se abre encima, con `abrir()`.
 */
@Component({
  selector: 'app-detalle',
  template: `
    <button #volver type="button" class="boton boton-secundario" (click)="cerrar()">
      Volver a la lista
    </button>
    <ng-content />
  `,
  styles: `
    :host {
      position: sticky;
      top: 1.5rem;
    }
    button {
      display: none;
    }
    @media (max-width: 62rem) {
      :host {
        position: fixed;
        z-index: 1;
        inset: 0;
        display: none;
        align-content: start;
        gap: 1rem;
        padding: 1rem;
        overflow: auto;
        overscroll-behavior: contain;
        background: var(--menta-claro);
      }
      :host(.abierto) {
        display: grid;
      }
      button {
        display: flex;
        justify-self: start;
      }
    }
  `,
  host: { '[class.abierto]': 'abierto()', '(keydown.escape)': 'cerrar()' },
})
export class Detalle {
  private readonly volver = viewChild.required<ElementRef<HTMLButtonElement>>('volver');
  private origen: HTMLElement | null = null;

  protected readonly abierto = signal(false);

  abrir(): void {
    this.origen = document.activeElement as HTMLElement | null;
    this.abierto.set(true);
    // En pantallas anchas el botón no se ve, y el foco se queda en la lista
    setTimeout(() => this.volver().nativeElement.focus());
  }

  cerrar(): void {
    if (this.abierto()) {
      this.abierto.set(false);
      setTimeout(() => this.origen?.focus());
    }
  }
}
