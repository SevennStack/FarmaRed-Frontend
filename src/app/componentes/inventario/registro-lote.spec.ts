import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../../environments/environment';
import { elegir, enviar, errorEn, escribir } from '../../pruebas';
import { RegistroLote } from './registro-lote';

describe('RegistroLote', () => {
  const ruta = `${environment.apiUrl}/lotes`;
  let fixture: ComponentFixture<RegistroLote>;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(RegistroLote);
    http
      .expectOne((request) => request.url === `${environment.apiUrl}/productos`)
      .flush([
        {
          id: 3,
          codigo: 'MED-001',
          nombre: 'Amoxicilina',
          presentacion: 'Caja de 21',
          precio: 20,
          categoria: 'Antibióticos',
          requiereReceta: false,
          existenciaMinima: 10,
          activo: true,
        },
      ]);
    http
      .expectOne(`${environment.apiUrl}/proveedores`)
      .flush([{ id: 5, nombre: 'Distribuidora', nit: '123-4', telefono: '5555' }]);
    http
      .expectOne((request) => request.url === ruta && request.method === 'GET')
      .flush({ contenido: [], totalElementos: 0, totalPaginas: 0, pagina: 0, tamanio: 10 });
    await fixture.whenStable();
    elegir(fixture, 'productoId', 'MED-001 - Amoxicilina');
    escribir(fixture, 'numero', 'L-100');
    escribir(fixture, 'cantidad', '100');
    escribir(fixture, 'costo', '2.50');
    escribir(fixture, 'fechaVencimiento', '2026-12-31');
    elegir(fixture, 'proveedorId', 'Distribuidora');
  });

  it('registra el lote con todos sus datos', async () => {
    await enviar(fixture);

    const solicitud = http.expectOne(
      (request) => request.url === ruta && request.method === 'POST',
    );
    expect(solicitud.request.body).toEqual({
      productoId: 3,
      numero: 'L-100',
      cantidad: 100,
      costo: 2.5,
      fechaVencimiento: '2026-12-31',
      proveedorId: 5,
    });
    solicitud.flush({
      id: 10,
      productoId: 3,
      producto: 'Amoxicilina',
      numero: 'L-100',
      cantidad: 100,
      costo: 2.5,
      fechaVencimiento: '2026-12-31',
      proveedorId: 5,
      proveedor: 'Distribuidora',
      sucursalId: 1,
      existencia: 100,
    });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role=status]').textContent).toContain(
      'existencia',
    );
    expect(fixture.nativeElement.querySelector('#numero').value).toBe('');
    expect(fixture.nativeElement.querySelector('button[type=submit]').disabled).toBe(false);
  });

  it('muestra el rechazo de un lote vencido', async () => {
    await enviar(fixture);
    http
      .expectOne((request) => request.url === ruta && request.method === 'POST')
      .flush(
        { mensaje: 'El lote está vencido.', campos: { fechaVencimiento: 'El lote está vencido.' } },
        { status: 400, statusText: 'Bad Request' },
      );
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('[role=alert]').textContent).toContain('vencido');
    expect(errorEn(fixture, 'fechaVencimiento')).toContain('vencido');
  });

  it('no envía una cantidad cero', async () => {
    escribir(fixture, 'cantidad', '0');

    await enviar(fixture);

    http.expectNone((request) => request.url === ruta && request.method === 'POST');
    expect(errorEn(fixture, 'cantidad')).toContain('mayor que cero');
  });
});
