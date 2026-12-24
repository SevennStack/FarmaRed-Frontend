import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../../../environments/environment';
import { Sucursales } from './sucursales';

describe('Sucursales', () => {
  async function abrirCon(registros: object[], usuarios: object[] = []): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(Sucursales);
    TestBed.inject(HttpTestingController)
      .expectOne(`${environment.apiUrl}/sucursales`)
      .flush(registros);
    TestBed.inject(HttpTestingController)
      .expectOne(`${environment.apiUrl}/usuarios`)
      .flush(usuarios);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  // HU-11 C2
  it('muestra los datos de cada registro', async () => {
    // Dada una sucursal registrada, cuando se abre la lista
    const pantalla = await abrirCon([{ id: 1, nombre: 'Oriente', direccion: 'Zona 8' }]);

    // Entonces se ven su nombre y su dirección
    const celdas = [...pantalla.querySelectorAll('tbody th, tbody .dibujo ~ td')].map((celda) =>
      celda.textContent?.trim(),
    );
    expect(celdas).toEqual(['Oriente', 'Zona 8']);
  });

  it('muestra en el detalle solo el personal activo de esa sucursal', async () => {
    // Dados un usuario activo, uno inactivo y uno de otra sucursal
    const juan = {
      id: 1,
      nombreCompleto: 'Juan Pérez',
      rol: 'CAJERO',
      activo: true,
      sucursalId: 1,
    };

    // Cuando se abre la lista
    const pantalla = await abrirCon(
      [{ id: 1, nombre: 'Oriente', direccion: 'Zona 8' }],
      [
        juan,
        { ...juan, id: 2, nombreCompleto: 'Ana López', activo: false },
        { ...juan, id: 3, nombreCompleto: 'Luis Gómez', sucursalId: 2 },
      ],
    );

    // Entonces el detalle solo muestra al activo de esa sucursal
    const detalle = pantalla.querySelector('app-detalle')?.textContent;
    expect(detalle).toContain('Juan Pérez');
    expect(detalle).not.toContain('Ana López');
    expect(detalle).not.toContain('Luis Gómez');
  });

  it('invita a registrar cuando la lista está vacía', async () => {
    // Dada una lista vacía, cuando se abre, entonces indica que todavía no hay registros
    expect((await abrirCon([])).querySelector('.vacio')?.textContent).toContain('Todavía no hay');
  });
});
