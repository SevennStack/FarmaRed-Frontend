import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { conSesion } from '../../pruebas';
import { Inicio } from './inicio';

describe('Inicio', () => {
  it('saluda al usuario y muestra solo sus opciones', async () => {
    // Dado un cajero con sesión
    conSesion('CAJERO');
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient()],
    });

    // Cuando abre la pantalla de inicio
    const fixture = TestBed.createComponent(Inicio);
    await fixture.whenStable();

    // Entonces ve su nombre y solo las opciones de su rol
    const pantalla: HTMLElement = fixture.nativeElement;
    expect(pantalla.querySelector('h1')?.textContent).toContain('Juan Pérez');
    expect(
      [...pantalla.querySelectorAll('li')].map((opcion) => opcion.textContent?.trim()),
    ).toEqual(['Nueva venta', 'Cierre de turno']);
  });
});
