import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { elegir, enviar, escribir, pulsar } from '../../pruebas';
import { LotePorVencer } from '../../servicios/lotes.service';
import { ReporteLotesPorVencer } from './lotes-por-vencer';

describe('Reporte de lotes por vencer', () => {
  const VITAMINA: LotePorVencer = {
    id: 9,
    sucursalId: 2,
    sucursal: 'Norte',
    productoId: 10,
    producto: 'Vitamina C 500 mg',
    numero: 'VIT-01',
    cantidad: 25,
    fechaVencimiento: '2026-01-10',
    estado: 'POR_VENCER',
  };
  const AMOXICILINA: LotePorVencer = {
    id: 3,
    sucursalId: 1,
    sucursal: 'Centro',
    productoId: 1,
    producto: 'Amoxicilina 500 mg',
    numero: 'AMO-01',
    cantidad: 18,
    fechaVencimiento: '2026-02-09',
    estado: 'POR_VENCER',
  };
  let fixture: ComponentFixture<ReporteLotesPorVencer>;
  let pantalla: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ReporteLotesPorVencer);
    pantalla = fixture.nativeElement;
    http.expectOne(`${environment.apiUrl}/sucursales`).flush([
      { id: 1, nombre: 'Centro', direccion: 'Zona 1' },
      { id: 2, nombre: 'Norte', direccion: 'Zona 2' },
    ]);
  });

  afterEach(() => http.verify());

  const consulta = (): TestRequest =>
    http.expectOne(({ url }) => url === `${environment.apiUrl}/reportes/lotes-por-vencer`);

  /** Los filtros que recibió la API, como «pagina=0&tamanio=10». */
  const filtrosDe = ({ request }: TestRequest): string => request.params.toString();

  async function responder(
    solicitud: TestRequest,
    contenido: LotePorVencer[],
    { pagina = 0, totalElementos = contenido.length } = {},
  ): Promise<void> {
    const totalPaginas = Math.ceil(totalElementos / 10);
    solicitud.flush({ contenido, totalElementos, totalPaginas, pagina, tamanio: 10 });
    await fixture.whenStable();
  }

  /** Texto de cada celda, sin las líneas que solo se ven en pantallas angostas. */
  const celdas = () =>
    [...pantalla.querySelectorAll('tbody tr')].map((fila) =>
      [...fila.children].map((celda) => {
        const copia = celda.cloneNode(true) as HTMLElement;
        copia.querySelectorAll('.compacta').forEach((linea) => linea.remove());
        return copia.textContent?.trim();
      }),
    );

  // HU-29 C1
  it('al abrir muestra los lotes de las dos sucursales en el orden de la API', async () => {
    // Dado que dos sucursales tienen lotes por vencer, cuando se abre el reporte
    const solicitud = consulta();
    await responder(solicitud, [VITAMINA, AMOXICILINA]);

    // Entonces se consulta sin filtros y se ven los de ambas, primero el que vence antes
    expect(filtrosDe(solicitud)).toBe('pagina=0&tamanio=10');
    expect(celdas()).toEqual([
      ['10/01/2026', 'Norte', 'Vitamina C 500 mg', 'VIT-01', '25', 'Por vencer'],
      ['09/02/2026', 'Centro', 'Amoxicilina 500 mg', 'AMO-01', '18', 'Por vencer'],
    ]);
    expect(pantalla.querySelector('.estado-peligro')).toBeNull();
    expect(pantalla.querySelector('app-paginacion')).toBeNull();
  });

  // HU-29 C2
  it('indica que no hay lotes por vencer', async () => {
    // Dado que ningún lote vence en los próximos 30 días, cuando se abre el reporte
    await responder(consulta(), []);

    // Entonces lo indica sin mostrar la tabla
    expect(pantalla.querySelector('[role=status]')?.textContent).toContain(
      'No hay lotes por vencer',
    );
    expect(pantalla.querySelector('table')).toBeNull();
  });

  it('en pantallas angostas conserva los datos de las columnas ocultas', async () => {
    // Dado un lote por vencer, cuando se ocultan las columnas de esos datos
    await responder(consulta(), [VITAMINA]);

    // Entonces siguen debajo de la fecha y del producto
    const lineas = [...pantalla.querySelectorAll('tbody .compacta')].map((e) => e.textContent);
    expect(lineas).toEqual(['Por vencer', 'Norte', 'Lote VIT-01', 'Cantidad: 25']);
  });

  it('filtra por sucursal y fechas, y marca los lotes vencidos', async () => {
    // Dado el reporte abierto
    await responder(consulta(), [AMOXICILINA]);

    // Cuando se elige una sucursal y un rango de fechas
    elegir(fixture, 'sucursal', 'Norte');
    escribir(fixture, 'fecha-desde', '2026-01-01');
    escribir(fixture, 'fecha-hasta', '2026-03-31');
    await enviar(fixture);

    // Entonces la API recibe los filtros y el lote vencido se distingue
    const solicitud = consulta();
    expect(filtrosDe(solicitud)).toBe(
      'sucursalId=2&fechaDesde=2026-01-01&fechaHasta=2026-03-31&pagina=0&tamanio=10',
    );
    await responder(solicitud, [{ ...VITAMINA, estado: 'VENCIDO' }]);
    expect(pantalla.querySelector('.estado-peligro')?.textContent).toBe('Vencido');
  });

  it.each([
    ['2026-01-01', '', 'Selecciona la fecha inicial y la fecha final.'],
    ['', '2026-01-01', 'Selecciona la fecha inicial y la fecha final.'],
    ['2026-01-02', '2026-01-01', 'La fecha inicial no puede ser posterior a la fecha final.'],
  ])('con las fechas «%s» y «%s» avisa sin consultar la API', async (desde, hasta, mensaje) => {
    // Dado el reporte abierto
    await responder(consulta(), [VITAMINA]);

    // Cuando se aplica un rango incompleto o invertido
    escribir(fixture, 'fecha-desde', desde);
    escribir(fixture, 'fecha-hasta', hasta);
    await enviar(fixture);

    // Entonces se ve el motivo. Que no se consulte lo comprueba http.verify
    expect(pantalla.querySelector('[role=alert]')?.textContent).toContain(mensaje);
  });

  it('al cambiar de página usa los filtros aplicados y no los que se editan', async () => {
    // Dado el reporte del Norte, con dos páginas
    await responder(consulta(), []);
    elegir(fixture, 'sucursal', 'Norte');
    await enviar(fixture);
    await responder(consulta(), [VITAMINA], { totalElementos: 11 });

    // Cuando se elige otra sucursal sin aplicarla y se pasa de página
    elegir(fixture, 'sucursal', 'Centro');
    await pulsar(fixture, 'Siguiente');

    // Entonces la segunda página sigue siendo la del Norte
    const solicitud = consulta();
    expect(filtrosDe(solicitud)).toBe('sucursalId=2&pagina=1&tamanio=10');
    await responder(solicitud, [VITAMINA], { pagina: 1, totalElementos: 11 });
  });

  it('restablecer limpia los filtros y vuelve al reporte inicial', async () => {
    // Dado el reporte filtrado
    await responder(consulta(), []);
    elegir(fixture, 'sucursal', 'Norte');
    escribir(fixture, 'fecha-desde', '2026-01-01');
    escribir(fixture, 'fecha-hasta', '2026-03-31');
    await enviar(fixture);
    await responder(consulta(), []);

    // Cuando se restablece
    await pulsar(fixture, 'Restablecer');

    // Entonces se consulta sin filtros y los campos quedan vacíos
    const solicitud = consulta();
    expect(filtrosDe(solicitud)).toBe('pagina=0&tamanio=10');
    await responder(solicitud, [VITAMINA]);
    const valores = [...pantalla.querySelectorAll<HTMLInputElement>('form select, form input')];
    expect(valores.map(({ value }) => value)).toEqual(['0', '', '']);
  });

  it('muestra el error de la API y no dice que no hay lotes', async () => {
    // Dada una falla de la API, cuando se abre el reporte
    consulta().flush(
      { codigo: 'ERROR_INTERNO', mensaje: 'No se pudo consultar el reporte.' },
      { status: 500, statusText: 'Error' },
    );
    await fixture.whenStable();

    // Entonces se ve el mensaje, y no el del reporte vacío
    expect(pantalla.querySelector('[role=alert]')?.textContent).toContain('No se pudo consultar');
    expect(pantalla.querySelector('.vacio')).toBeNull();
  });
});
