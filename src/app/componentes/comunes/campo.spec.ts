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
    const fixture = TestBed.createComponent(Prueba);
    await fixture.whenStable();
    const control: HTMLInputElement = fixture.nativeElement.querySelector('input');
    expect(control.labels?.[0].textContent).toBe('Precio');
    expect(control.getAttribute('aria-invalid')).toBe('false');

    fixture.componentInstance.error.set('El precio debe ser mayor que cero.');
    await fixture.whenStable();

    expect(control.getAttribute('aria-invalid')).toBe('true');
    const nota = fixture.nativeElement.querySelector(
      '#' + control.getAttribute('aria-describedby'),
    );
    expect(nota.textContent).toContain('mayor que cero');
  });
});
