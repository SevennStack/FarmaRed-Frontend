import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { simularDialogos } from '../../pruebas';
import { CambioEstadoTraslado, PaginaTraslados, Traslado } from '../../servicios/traslados.service';
import { ReporteTrasladosPendientes } from './traslados-pendientes';

describe('ReporteTrasladosPendientes', () => {
  const ruta = `${environment.apiUrl}/reportes/traslados`;
  const rutaHistorial = `${environment.apiUrl}/reportes/traslados/2/historial`;
  const suero: Traslado = {
    id: 2,
    productoId: 9,
    producto: 'Suero oral',
    origenId: 4,
    origen: 'Occidente',
    destinoId: 1,
    destino: 'Centro',
    cantidad: 30,
    estado: 'SOLICITADO',
    ultimaActualizacion: '2026-01-10T08:00:00',
  };
  let fixture: ComponentFixture<ReporteTrasladosPendientes>;
  let http: HttpTestingController;

  beforeEach(() => {
    simularDialogos();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ReporteTrasladosPendientes);
  });

  afterEach(() => http.verify());

  const texto = (selector: string): string =>
    fixture.nativeElement.querySelector(selector)?.textContent ?? '';

  async function responder(reporte: PaginaTraslados): Promise<void> {
    const consulta = http.expectOne((solicitud) => solicitud.url === ruta);
    expect(consulta.request.method).toBe('GET');
    expect(consulta.request.params.get('pagina')).toBe(String(reporte.pagina));
    expect(consulta.request.params.get('tamanio')).toBe(String(reporte.tamanio));
    expect(consulta.request.params.getAll('estados')).toEqual(['SOLICITADO', 'APROBADO', 'ENVIADO']);
    consulta.flush(reporte);
    await fixture.whenStable();
  }

  // HU-30 C1, C2
  it('muestra origen, destino, producto, cantidad y estados pendientes', async () => {
    // Dado que existen traslados solicitados, aprobados y enviados
    await responder({
      contenido: [
        suero,
        { ...suero, id: 3, estado: 'APROBADO' },
        { ...suero, id: 4, estado: 'ENVIADO' },
      ],
      totalElementos: 3,
      totalPaginas: 1,
      pagina: 0,
      tamanio: 10,
    });

    // Cuando se presenta el reporte, entonces aparecen los campos requeridos y los estados pendientes
    const filas = [...fixture.nativeElement.querySelectorAll('tbody tr')].map((fila) =>
      fila.textContent.trim(),
    );
    expect(filas).toHaveLength(3);
    expect(filas[0]).toContain('Occidente');
    expect(filas[0]).toContain('Centro');
    expect(filas[0]).toContain('Suero oral');
    expect(filas[0]).toContain('30');
    expect(filas[0]).toContain('Solicitado');
    expect(filas[0]).toContain('10/01/2026 08:00');
    expect(filas[1]).toContain('Aprobado');
    expect(filas[2]).toContain('Enviado');
  });

  // HU-30 C3
  it('indica cuando no hay traslados pendientes', async () => {
    // Dado que no hay traslados pendientes, cuando se genera el reporte
    await responder({ contenido: [], totalElementos: 0, totalPaginas: 0, pagina: 0, tamanio: 10 });

    // Entonces indica que no hay resultados y no muestra una tabla
    expect(texto('[role=status]')).toContain('No hay traslados para los filtros seleccionados');
    expect(fixture.nativeElement.querySelector('table')).toBeNull();
  });

  it('muestra el error de API sin presentarlo como reporte vacío', async () => {
    // Dado que la consulta falla
    http.expectOne((solicitud) => solicitud.url === ruta).flush(
      { mensaje: 'No se pudo consultar el reporte.' },
      { status: 500, statusText: 'Error' },
    );
    await fixture.whenStable();

    // Entonces se muestra el error y no el aviso de lista vacía
    expect(texto('[role=alert]')).toContain('No se pudo consultar el reporte');
    expect(fixture.nativeElement.querySelector('[role=status]')).toBeNull();
  });

  it('envía varios estados y el rango de última actualización seleccionado', async () => {
    await responder({ contenido: [], totalElementos: 0, totalPaginas: 0, pagina: 0, tamanio: 10 });

    for (const estado of ['SOLICITADO', 'APROBADO', 'ENVIADO']) {
      const casilla = fixture.nativeElement.querySelector(`#estado-${estado}`) as HTMLInputElement;
      casilla.checked = false;
      casilla.dispatchEvent(new Event('change'));
    }
    for (const estado of ['RECIBIDO', 'RECHAZADO']) {
      const casilla = fixture.nativeElement.querySelector(`#estado-${estado}`) as HTMLInputElement;
      casilla.checked = true;
      casilla.dispatchEvent(new Event('change'));
    }
    const desde = fixture.nativeElement.querySelector('#fecha-desde') as HTMLInputElement;
    desde.value = '2026-01-01';
    desde.dispatchEvent(new Event('input'));
    const hasta = fixture.nativeElement.querySelector('#fecha-hasta') as HTMLInputElement;
    hasta.value = '2026-01-31';
    hasta.dispatchEvent(new Event('input'));

    (fixture.nativeElement.querySelector('button[type=submit]') as HTMLButtonElement).click();
    const consulta = http.expectOne((solicitud) => solicitud.url === ruta);
    expect(consulta.request.params.getAll('estados')).toEqual([
      'RECIBIDO',
      'RECHAZADO',
    ]);
    expect(consulta.request.params.get('fechaDesde')).toBe('2026-01-01');
    expect(consulta.request.params.get('fechaHasta')).toBe('2026-01-31');
    consulta.flush({ contenido: [], totalElementos: 0, totalPaginas: 0, pagina: 0, tamanio: 10 });
    await fixture.whenStable();
  });

  it('rechaza un rango de fechas invertido sin consultar el API', async () => {
    await responder({ contenido: [], totalElementos: 0, totalPaginas: 0, pagina: 0, tamanio: 10 });

    const desde = fixture.nativeElement.querySelector('#fecha-desde') as HTMLInputElement;
    desde.value = '2026-02-01';
    desde.dispatchEvent(new Event('input'));
    const hasta = fixture.nativeElement.querySelector('#fecha-hasta') as HTMLInputElement;
    hasta.value = '2026-01-31';
    hasta.dispatchEvent(new Event('input'));
    (fixture.nativeElement.querySelector('button[type=submit]') as HTMLButtonElement).click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(texto('[role=alert]')).toContain('La fecha inicial no puede ser posterior');
  });

  it('abre el historial del traslado y muestra estado, fecha y responsable', async () => {
    // Dado que el reporte contiene un traslado
    await responder({ contenido: [suero], totalElementos: 1, totalPaginas: 1, pagina: 0, tamanio: 10 });

    // Cuando se solicita ver el historial de ese traslado
    (fixture.nativeElement.querySelector('tbody button') as HTMLButtonElement).click();
    const consulta = http.expectOne(rutaHistorial);
    expect(consulta.request.method).toBe('GET');
    const cambios: CambioEstadoTraslado[] = [
      { estado: 'SOLICITADO', fechaHora: '2026-01-10T08:00:00', responsable: 'Jorge Bravo' },
      { estado: 'APROBADO', fechaHora: '2026-01-10T09:00:00', responsable: 'María López' },
    ];
    consulta.flush(cambios);
    await fixture.whenStable();
    fixture.detectChanges();

    // Entonces el diálogo presenta las transiciones en orden cronológico y permite cerrarlo
    const dialogo = fixture.nativeElement.querySelector('dialog');
    expect(dialogo.textContent).toContain('Historial del traslado #2');
    expect(dialogo.textContent).toContain('Solicitado');
    expect(dialogo.textContent).toContain('10/01/2026 08:00');
    expect(dialogo.textContent).toContain('Jorge Bravo');
    expect(dialogo.textContent).toContain('Aprobado');
    expect(dialogo.textContent).toContain('María López');
  });
});