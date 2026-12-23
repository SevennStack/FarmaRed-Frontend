import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { Campo } from './campo';

@Component({
  imports: [Campo],
  template: `<app-campo para="precio" etiqueta="Precio" [error]="error()"
    ><input id="precio"
  /></app-campo>`,
})
class Prueba {
  readonly error = signal('');
}

describe('Campo', () => {
  it('relaciona el control con su etiqueta y su error', async () => {
    // Dado un campo sin error
    const fixture = TestBed.createComponent(Prueba);
    await fixture.whenStable();

    // Cuando se muestra, entonces tiene su etiqueta y no está marcado
    const control: HTMLInputElement = fixture.nativeElement.querySelector('input');
    expect(control.labels?.[0].textContent).toBe('Precio');
    expect(control.getAttribute('aria-invalid')).toBe('false');

    // Cuando recibe un error
    fixture.componentInstance.error.set('El precio debe ser mayor que cero.');
    await fixture.whenStable();

    // Entonces queda marcado y enlazado con el mensaje
    expect(control.getAttribute('aria-invalid')).toBe('true');
    const nota = fixture.nativeElement.querySelector(
      '#' + control.getAttribute('aria-describedby'),
    );
    expect(nota.textContent).toContain('mayor que cero');
  });
});
