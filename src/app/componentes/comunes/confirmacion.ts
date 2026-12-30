import { Component, ElementRef, input, output, viewChild } from '@angular/core';

/** Pide confirmar una operación. Se abre con `abrir()`; la tecla Escape la cancela. */
@Component({
  selector: 'app-confirmacion',
  template: `
    <dialog #dialogo aria-labelledby="confirmacion-titulo" (cancel)="cancelado.emit()">
      <h2 id="confirmacion-titulo">{{ titulo() }}</h2>
      <p><ng-content /></p>
      <div class="acciones">
        <button type="button" class="boton boton-secundario" (click)="cancelar()">
          Cancelar
        </button>
        <button type="button" class="boton boton-peligro" (click)="confirmar()">
          {{ accion() }}
        </button>
      </div>
    </dialog>
  `,
  styles: `
    dialog {
      max-width: min(30rem, calc(100vw - 2rem));
      padding: 1.5rem;
      color: inherit;
      border: 0;
      border-top: 0.5rem solid var(--coral);
      border-radius: var(--redondeo);
    }
    dialog::backdrop {
      background: rgb(8 71 69 / 60%);
    }
    p {
      margin: 0.75rem 0 1.5rem;
    }
  `,
})
export class Confirmacion {
  readonly titulo = input.required<string>();
  readonly accion = input.required<string>();
  readonly confirmado = output<void>();
  readonly cancelado = output<void>();

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  abrir(): void {
    this.dialogo().nativeElement.showModal();
  }

  protected cancelar(): void {
    this.dialogo().nativeElement.close();
    this.cancelado.emit();
  }

  protected confirmar(): void {
    this.dialogo().nativeElement.close();
    this.confirmado.emit();
  }
}
