import { Component, computed, input } from '@angular/core';

/** Ancho y alto de cada dibujo de public/ilustraciones/dibujos.svg */
const DIBUJOS = {
  caja: [74, 112],
  frasco: [72, 114],
  jarabe: [66, 150],
  tubo: [48, 130],
  gel: [64, 144],
  blister: [84, 122],
  sobre: [84, 114],
  proveedor: [118, 104],
  sucursal: [264, 240],
  persona: [70, 112],
  venta: [120, 112],
  recibo: [84, 116],
  traslado: [170, 104],
  alerta: [96, 116],
  reporte: [116, 112],
} as const;

const SEPARACION = 6;

export type Dibujo = keyof typeof DIBUJOS;
export type Tono = 'verde' | 'petroleo' | 'menta' | 'agua' | 'coral' | 'gris';

/** Dibujo decorativo. El texto de al lado dice lo que representa. */
@Component({
  selector: 'app-ilustracion',
  template: `
    <svg aria-hidden="true" [attr.viewBox]="'0 0 ' + ancho() + ' ' + alto()">
      @for (x of posiciones(); track x) {
        <use
          [attr.href]="'ilustraciones/dibujos.svg#' + dibujo()"
          [attr.x]="x"
          [attr.width]="medidas()[0]"
          [attr.height]="alto()"
        />
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      max-width: 100%;
      --a: var(--verde);
      --b: var(--petroleo);
      --piel: #d9a27a;
      --cabello: #1d2b2c;
    }
    :host(.petroleo) {
      --a: var(--petroleo);
      --b: var(--petroleo-oscuro);
      --piel: #b87a52;
    }
    :host(.menta) {
      --a: var(--menta);
      --b: var(--verde);
      --cabello: #6b3f2a;
    }
    :host(.agua) {
      --a: #2b9a8c;
      --b: var(--petroleo-oscuro);
    }
    :host(.coral) {
      --a: var(--coral);
      --b: var(--coral-texto);
      --piel: #f3c9a5;
      --cabello: #6b3f2a;
    }
    :host(.gris) {
      --a: #8aa3a0;
      --b: #6d8683;
      --cabello: #4c5b5d;
    }
    svg {
      display: block;
      width: 100%;
    }
  `,
  host: { '[class]': 'tono()', '[style.width.rem]': '(ancho() * escala()) / 16' },
})
export class Ilustracion {
  readonly dibujo = input.required<Dibujo>();
  readonly tono = input<Tono>('verde');
  readonly escala = input(1);
  readonly cantidad = input(1);

  protected readonly medidas = computed(() => DIBUJOS[this.dibujo()]);
  protected readonly alto = computed(() => this.medidas()[1]);
  protected readonly posiciones = computed(() =>
    Array.from({ length: this.cantidad() }, (_, i) => i * (this.medidas()[0] + SEPARACION)),
  );
  protected readonly ancho = computed(
    () => this.cantidad() * (this.medidas()[0] + SEPARACION) - SEPARACION,
  );
}
