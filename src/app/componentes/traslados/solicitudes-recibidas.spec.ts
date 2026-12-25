import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../../environments/environment';
import { enviar, errorEn, escribir, pulsar } from '../../pruebas';
import { Traslado } from '../../servicios/traslados.service';
import { SolicitudesRecibidas } from './solicitudes-recibidas';

describe('SolicitudesRecibidas', () => {
  const ruta = `${environment.apiUrl}/traslados`;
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
  };
  const metformina: Traslado = { ...suero, id: 7, producto: 'Metformina', destino: 'Sur' };
  let fixture: ComponentFixture<SolicitudesRecibidas>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SolicitudesRecibidas);
  });

  afterEach(() => http.verify());

  const texto = (selector: string): string =>
    fixture.nativeElement.querySelector(selector)?.textContent ?? '';
  const botones = (): string[] =>
    [...fixture.nativeElement.querySelectorAll('app-vitrina button')].map((boton) =>
      boton.textContent.trim(),
    );

  /** Responde la consulta de la lista. */
  async function recibir(contenido: Traslado[], pagina = 0, totalPaginas = 1): Promise<void> {
    const consulta = http.expectOne((solicitud) => solicitud.url === `${ruta}/solicitudes`);
    expect(consulta.request.params.get('pagina')).toBe(String(pagina));
    consulta.flush({
      contenido,
      totalElementos: contenido.length,
      totalPaginas,
      pagina,
      tamanio: 10,
    });
    await fixture.whenStable();
  }

  async function rechazarCon(motivo: string): Promise<void> {
    await recibir([suero, metformina]);
    await pulsar(fixture, 'Suero oral');
    await pulsar(fixture, 'Rechazar');
    escribir(fixture, 'motivo', motivo);
    await enviar(fixture);
  }

  it('muestra el producto, la cantidad, el destino y el estado', async () => {
    await recibir([suero]);

    const fila = texto('tbody tr');
    for (const dato of ['Suero oral', '30', 'Centro', 'Solicitado']) {
      expect(fila).toContain(dato);
    }
  });

  it('avisa si no hay solicitudes', async () => {
    await recibir([]);

    expect(texto('[role=status]')).toContain('No hay solicitudes');
    expect(fixture.nativeElement.querySelector('table')).toBeNull();
  });

  it('muestra el mensaje si no puede consultar la lista', async () => {
    http
      .expectOne((solicitud) => solicitud.url === `${ruta}/solicitudes`)
      .flush({ mensaje: 'Ocurrió un error.' }, { status: 500, statusText: 'Error' });
    await fixture.whenStable();

    expect(texto('[role=alert]')).toContain('Ocurrió un error.');
    expect(fixture.nativeElement.textContent).not.toContain('No hay solicitudes');
  });

  // HU-23 C1
  it('avisa que quedó aprobado y actualiza la lista', async () => {
    // Dada una solicitud elegida
    await recibir([suero, metformina]);
    await pulsar(fixture, 'Suero oral');

    // Cuando la aprueba
    await pulsar(fixture, 'Aprobar');
    http
      .expectOne({ url: `${ruta}/2/aprobacion`, method: 'PATCH' })
      .flush({ ...suero, estado: 'APROBADO' });
    await recibir([metformina]);

    // Entonces ve el aviso y solo queda la otra solicitud, sin elegir
    expect(texto('[role=status]')).toContain(
      'El traslado quedó aprobado: 30 unidades de Suero oral para Centro.',
    );
    expect(texto('tbody')).not.toContain('Suero oral');
    expect(texto('tbody')).toContain('Metformina');
    expect(botones()).toEqual([]);
  });

  it('un doble clic aprueba una sola vez', async () => {
    await recibir([suero]);
    await pulsar(fixture, 'Suero oral');
    const boton: HTMLButtonElement = [
      ...fixture.nativeElement.querySelectorAll('app-vitrina button'),
    ].find((b) => b.textContent.trim() === 'Aprobar');

    // Cuando pulsa dos veces antes de que la pantalla se actualice
    boton.click();
    boton.click();
    await fixture.whenStable();

    // Entonces sale una sola solicitud; expectOne falla si hay dos
    const aprobacion = http.expectOne(`${ruta}/2/aprobacion`);
    expect(boton.disabled).toBe(true);
    aprobacion.flush({ ...suero, estado: 'APROBADO' });
    await recibir([]);
  });

  // HU-23 C2
  it('rechaza con el motivo y ya no ofrece aprobar ni rechazar', async () => {
    // Dada una solicitud, cuando la rechaza con un motivo
    await rechazarCon('  No alcanza para la semana ');
    const rechazo = http.expectOne({ url: `${ruta}/2/rechazo`, method: 'PATCH' });
    expect(rechazo.request.body).toEqual({ motivo: 'No alcanza para la semana' });

    // Y vuelve a enviar antes de la respuesta, entonces no se repite
    await enviar(fixture);
    http.expectNone(`${ruta}/2/rechazo`);

    rechazo.flush({ ...suero, estado: 'RECHAZADO' });
    await recibir([metformina]);

    // Entonces ve el aviso y la solicitud ya no se puede decidir
    expect(texto('[role=status]')).toContain('El traslado quedó rechazado');
    expect(texto('tbody')).not.toContain('Suero oral');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    expect(botones()).toEqual([]);

    // Y el motivo no pasa a la siguiente
    await pulsar(fixture, 'Metformina');
    await pulsar(fixture, 'Rechazar');
    expect(fixture.nativeElement.querySelector('#motivo').value).toBe('');
  });

  it.each([
    ['vacío', '', 'obligatorio'],
    ['en blanco', '   ', 'obligatorio'],
    ['de 251 caracteres', 'a'.repeat(251), '250 caracteres'],
  ])('no envía un motivo %s', async (_caso, motivo, mensaje) => {
    await rechazarCon(motivo);

    http.expectNone(`${ruta}/2/rechazo`);
    expect(errorEn(fixture, 'motivo')).toContain(mensaje);
  });

  it('acepta un motivo de 250 caracteres', async () => {
    await rechazarCon('a'.repeat(250));

    http.expectOne(`${ruta}/2/rechazo`);
  });

  // HU-23 C3
  it('muestra las unidades disponibles y el traslado sigue solicitado', async () => {
    await recibir([suero]);
    await pulsar(fixture, 'Suero oral');
    const mensaje =
      'Existencia insuficiente de Suero oral en la sucursal Occidente. Unidades disponibles: 10.';

    // Cuando la API rechaza la aprobación
    await pulsar(fixture, 'Aprobar');
    http
      .expectOne(`${ruta}/2/aprobacion`)
      .flush(
        { codigo: 'EXISTENCIA_INSUFICIENTE', mensaje, campos: {} },
        { status: 409, statusText: 'Conflict' },
      );
    await fixture.whenStable();

    // Entonces ve el mensaje y todavía puede decidir
    expect(texto('[role=alert]')).toContain(mensaje);
    expect(texto('tbody tr')).toContain('Solicitado');
    expect(botones()).toEqual(['Aprobar', 'Rechazar']);
    expect(fixture.nativeElement.querySelector('app-vitrina button').disabled).toBe(false);
  });

  // HU-23 C4
  it.each(['aprobar', 'rechazar'])(
    'al %s un traslado ya decidido, muestra el mensaje y actualiza la lista',
    async (accion) => {
      const mensaje =
        'Solo se puede aprobar o rechazar un traslado solicitado. Este traslado está aprobado.';
      if (accion === 'aprobar') {
        await recibir([suero, metformina]);
        await pulsar(fixture, 'Suero oral');
        await pulsar(fixture, 'Aprobar');
      } else {
        await rechazarCon('No alcanza');
      }

      // Cuando la API responde que ya no está solicitado
      http
        .expectOne((solicitud) => solicitud.method === 'PATCH')
        .flush(
          { codigo: 'ESTADO_TRASLADO_INVALIDO', mensaje, campos: {} },
          { status: 409, statusText: 'Conflict' },
        );
      await recibir([metformina]);

      // Entonces ve el mensaje, y la solicitud sale de la lista
      expect(texto('[role=alert]')).toContain(mensaje);
      expect(texto('tbody')).not.toContain('Suero oral');
      expect(botones()).toEqual([]);
    },
  );

  it('vuelve a la página anterior al decidir la única solicitud de la última', async () => {
    await recibir([suero], 0, 2);
    await pulsar(fixture, 'Siguiente');
    await recibir([metformina], 1, 2);
    await pulsar(fixture, 'Metformina');
    await pulsar(fixture, 'Aprobar');
    http.expectOne(`${ruta}/7/aprobacion`).flush({ ...metformina, estado: 'APROBADO' });

    await recibir([], 1, 1);
    await recibir([suero], 0, 1);

    expect(texto('tbody')).toContain('Suero oral');
  });
});
