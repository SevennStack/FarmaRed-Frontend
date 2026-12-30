import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { enviar, escribir, pulsar } from '../../pruebas';
import { PaginaProductosMasVendidos } from '../../servicios/ventas.service';
import { ReporteProductosMasVendidos } from './productos-mas-vendidos';

describe('Reporte de productos más vendidos', () => {
  const VACIO: PaginaProductosMasVendidos = {
    contenido: [],
    totalElementos: 0,
    totalPaginas: 0,
    pagina: 0,
    tamanio: 10,
  };
  const NOVIEMBRE: PaginaProductosMasVendidos = {
    ...VACIO,
    contenido: [
      { productoId: 7, producto: 'Producto X', cantidadVendida: 80 },
      { productoId: 3, producto: 'Producto Y', cantidadVendida: 50 },
    ],
    totalElementos: 2,
    totalPaginas: 1,
  };
  let fixture: ComponentFixture<ReporteProductosMasVendidos>;
  let pantalla: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ReporteProductosMasVendidos);
    pantalla = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  const consulta = (): TestRequest =>
    http.expectOne(({ url }) => url === `${environment.apiUrl}/reportes/productos-mas-vendidos`);
  const filas = (): string[][] =>
    [...pantalla.querySelectorAll('tbody tr')].map((fila) =>
      [...fila.children].map((celda) => celda.textContent!.trim()),
    );
  const alerta = (): string => pantalla.querySelector('[role=alert]')?.textContent ?? '';

  async function generar(desde: string, hasta: string): Promise<void> {
    escribir(fixture, 'fecha-desde', desde);
    escribir(fixture, 'fecha-hasta', hasta);
    await enviar(fixture);
  }

  async function responder(reporte: PaginaProductosMasVendidos): Promise<TestRequest> {
    const solicitud = consulta();
    solicitud.flush(reporte);
    await fixture.whenStable();
    return solicitud;
  }

  // HU-28 C1
  it('muestra los productos en el orden de unidades vendidas', async () => {
    // Dado que se vendieron 80 unidades de X y 50 de Y, cuando genera el reporte de noviembre
    await generar('2026-11-01', '2026-11-30');
    const { request } = await responder(NOVIEMBRE);

    // Entonces consulta ese rango y muestra primero X con 80 y luego Y con 50
    expect(request.method).toBe('GET');
    expect(request.params.get('fechaDesde')).toBe('2026-11-01');
    expect(request.params.get('fechaHasta')).toBe('2026-11-30');
    expect(request.params.get('pagina')).toBe('0');
    expect(filas()).toEqual([
      ['Producto X', '80'],
      ['Producto Y', '50'],
    ]);
  });

  it('rechaza una fecha inicial posterior a la final sin consultar', async () => {
    // Dado un rango invertido, cuando genera el reporte
    await generar('2026-11-30', '2026-11-01');

    // Entonces indica el motivo y no consulta (lo comprueba http.verify)
    expect(alerta()).toContain('La fecha inicial no puede ser posterior a la fecha final.');
    expect(pantalla.querySelector('table')).toBeNull();
  });

  it.each([
    ['', ''],
    ['2026-11-01', ''],
    ['', '2026-11-30'],
  ])('pide las dos fechas si recibe "%s" y "%s"', async (desde, hasta) => {
    // Dado un rango incompleto, cuando genera el reporte, entonces pide las fechas y no consulta
    await generar(desde, hasta);

    expect(alerta()).toContain('Selecciona la fecha inicial y la fecha final.');
  });

  // HU-28 C2
  it('indica cuando no hay ventas en el rango', async () => {
    // Dado un rango sin ventas, cuando genera el reporte
    await generar('2026-11-01', '2026-11-30');
    await responder(VACIO);

    // Entonces lo indica y no muestra una tabla
    expect(pantalla.querySelector('[role=status]')?.textContent).toContain(
      'No hay ventas para las fechas seleccionadas.',
    );
    expect(pantalla.querySelector('table')).toBeNull();
  });

  it('consulta la página siguiente con el mismo rango', async () => {
    // Dado un reporte de dos páginas
    await generar('2026-11-01', '2026-11-30');
    await responder({ ...NOVIEMBRE, totalElementos: 12, totalPaginas: 2 });

    // Cuando pasa a la siguiente, entonces la consulta conserva las fechas
    await pulsar(fixture, 'Siguiente');
    const { request } = await responder({
      ...NOVIEMBRE,
      pagina: 1,
      totalElementos: 12,
      totalPaginas: 2,
    });
    expect(request.params.get('pagina')).toBe('1');
    expect(request.params.get('fechaDesde')).toBe('2026-11-01');
    expect(request.params.get('fechaHasta')).toBe('2026-11-30');
  });

  it('muestra el error del servidor y quita el reporte anterior', async () => {
    // Dado un reporte ya generado
    await generar('2026-11-01', '2026-11-30');
    await responder(NOVIEMBRE);

    // Cuando la siguiente consulta falla
    await enviar(fixture);
    consulta().flush(
      { mensaje: 'No se pudo generar el reporte.' },
      { status: 500, statusText: 'Error' },
    );
    await fixture.whenStable();

    // Entonces muestra el error, sin datos viejos, y permite intentarlo de nuevo
    expect(alerta()).toContain('No se pudo generar el reporte.');
    expect(pantalla.querySelector('table')).toBeNull();
    expect(pantalla.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled).toBe(false);
  });

  it('al restablecer quita las fechas y el reporte', async () => {
    // Dado un reporte ya generado
    await generar('2026-11-01', '2026-11-30');
    await responder(NOVIEMBRE);

    // Cuando restablece los filtros, entonces vuelve al estado inicial
    await pulsar(fixture, 'Restablecer');
    expect(pantalla.querySelector('table')).toBeNull();
    expect(pantalla.querySelector<HTMLInputElement>('#fecha-desde')!.value).toBe('');
    expect(pantalla.querySelector<HTMLInputElement>('#fecha-hasta')!.value).toBe('');
  });
});
