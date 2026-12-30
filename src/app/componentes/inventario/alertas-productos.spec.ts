import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { AlertasProductos } from './alertas-productos';

describe('Alertas de productos', () => {
  function abrir(): ComponentFixture<AlertasProductos> {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    return TestBed.createComponent(AlertasProductos);
  }

  const consulta = () =>
    TestBed.inject(HttpTestingController).expectOne(`${environment.apiUrl}/productos/alertas`);

  async function abrirCon(alertas: object[]): Promise<HTMLElement> {
    const fixture = abrir();
    consulta().flush(alertas);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  // HU-15 C1
  it('muestra cada producto con su existencia y su mínimo', async () => {
    // Dado un producto con mínimo de 20 del que quedan 19, cuando se abren las alertas
    const pantalla = await abrirCon([
      {
        id: 9,
        codigo: 'MED-009',
        nombre: 'Suero oral',
        presentacion: 'Sobre de 27.9 g',
        existencia: 19,
        existenciaMinima: 20,
      },
    ]);

    // Entonces se ven sus datos, su existencia y su mínimo, en ese orden
    const textos = (selector: string) =>
      [...pantalla.querySelectorAll(selector)].map((e) => e.textContent?.trim());
    expect(textos('thead th')).toEqual(['Producto', 'Existencia', 'Mínimo']);
    expect(textos('tbody td')).toEqual(['19', '20']);
    expect(pantalla.querySelector('tbody th')?.textContent).toContain('Suero oral');
    expect(textos('tbody .detalle')).toEqual(['MED-009 - Sobre de 27.9 g']);
  });

  // HU-15 C3
  it('muestra el cero de un producto al que solo le quedan unidades vencidas', async () => {
    // Dado un producto sin unidades vigentes, cuando se abren las alertas
    const pantalla = await abrirCon([
      {
        id: 7,
        codigo: 'MED-007',
        nombre: 'Omeprazol 20 mg',
        presentacion: 'Caja de 14 cápsulas',
        existencia: 0,
        existenciaMinima: 10,
      },
    ]);

    // Entonces aparece con existencia de cero
    expect(pantalla.querySelector('tbody td')?.textContent).toBe('0');
  });

  it('avisa cuando ningún producto está bajo el mínimo', async () => {
    // Dada una sucursal sin alertas, cuando se abre la pantalla
    const pantalla = await abrirCon([]);

    // Entonces lo indica sin mostrar la tabla
    expect(pantalla.querySelector('.vacio')?.textContent).toContain('Ningún producto');
    expect(pantalla.querySelector('table')).toBeNull();
  });

  it('muestra el error de la API y no dice que no hay alertas', async () => {
    // Dada una falla de la API
    const fixture = abrir();
    consulta().flush(
      { codigo: 'OPERACION_NO_PERMITIDA', mensaje: 'Tu rol no permite hacer esta operación.' },
      { status: 403, statusText: 'Forbidden' },
    );

    // Cuando se muestra la pantalla
    await fixture.whenStable();

    // Entonces se ve el mensaje, y no el de la lista vacía
    const pantalla: HTMLElement = fixture.nativeElement;
    expect(pantalla.querySelector('[role=alert]')?.textContent).toContain('Tu rol no permite');
    expect(pantalla.querySelector('.vacio')).toBeNull();
  });
});
