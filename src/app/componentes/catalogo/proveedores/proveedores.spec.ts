import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../../../environments/environment';
import { Proveedores } from './proveedores';

describe('Proveedores', () => {
  async function abrirCon(registros: object[]): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(Proveedores);
    TestBed.inject(HttpTestingController)
      .expectOne(`${environment.apiUrl}/proveedores`)
      .flush(registros);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  // HU-10 C2
  it('muestra los datos de cada registro', async () => {
    // Dado un proveedor registrado, cuando se abre la lista
    const pantalla = await abrirCon([
      { id: 1, nombre: 'Distribuidora', nit: '123-4', telefono: '5555-0101' },
    ]);

    // Entonces se ven sus datos en la tabla y en el detalle
    const celdas = [...pantalla.querySelectorAll('tbody th, tbody .dibujo ~ td')].map((celda) =>
      celda.textContent?.trim(),
    );
    expect(celdas).toEqual(['Distribuidora', '123-4', '5555-0101']);
    expect(pantalla.querySelector('app-detalle')?.textContent).toContain('5555-0101');
  });

  it('invita a registrar cuando la lista está vacía', async () => {
    // Dada una lista vacía, cuando se abre, entonces indica que todavía no hay registros
    expect((await abrirCon([])).querySelector('.vacio')?.textContent).toContain('Todavía no hay');
  });
});
