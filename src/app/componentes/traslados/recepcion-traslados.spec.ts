import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../../environments/environment';
import { pulsar, simularDialogos } from '../../pruebas';
import { Traslado } from '../../servicios/traslados.service';
import { RecepcionTraslados } from './recepcion-traslados';

describe('RecepcionTraslados', () => {
  const ruta = `${environment.apiUrl}/traslados`;
  const vitamina: Traslado = {
    id: 4,
    productoId: 10,
    producto: 'Vitamina C',
    origenId: 2,
    origen: 'Norte',
    destinoId: 3,
    destino: 'Sur',
    cantidad: 10,
    estado: 'ENVIADO',
  };
  const suero: Traslado = { ...vitamina, id: 8, producto: 'Suero oral', origen: 'Occidente' };
  let fixture: ComponentFixture<RecepcionTraslados>;
  let http: HttpTestingController;

  beforeEach(() => {
    simularDialogos();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(RecepcionTraslados);
  });

  afterEach(() => http.verify());

  const texto = (selector: string): string =>
    fixture.nativeElement.querySelector(selector)?.textContent ?? '';

  /** Responde la consulta de la lista. */
  async function listar(contenido: Traslado[], pagina = 0, totalPaginas = 1): Promise<void> {
    const consulta = http.expectOne((solicitud) => solicitud.url === `${ruta}/recepciones`);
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

  /** Recibe el primero de la lista y devuelve la solicitud, sin responderla. */
  async function recibirElPrimero() {
    await pulsar(fixture, 'Recibir');
    await pulsar(fixture, 'Confirmar recepción');
    return http.expectOne({ url: `${ruta}/4/recepcion`, method: 'PATCH' });
  }

  it('muestra el producto, la cantidad, el origen y el estado', async () => {
    await listar([vitamina]);

    const fila = texto('tbody tr');
    for (const dato of ['Vitamina C', '10', 'Norte', 'Enviado']) {
      expect(fila).toContain(dato);
    }
  });

  it('avisa si no hay traslados por recibir', async () => {
    await listar([]);

    expect(texto('[role=status]')).toContain('No hay traslados por recibir.');
    expect(fixture.nativeElement.querySelector('table')).toBeNull();
  });

  it('muestra el mensaje si no puede consultar la lista', async () => {
    http
      .expectOne((solicitud) => solicitud.url === `${ruta}/recepciones`)
      .flush({ mensaje: 'Ocurrió un error.' }, { status: 500, statusText: 'Error' });
    await fixture.whenStable();

    expect(texto('[role=alert]')).toContain('Ocurrió un error.');
    expect(fixture.nativeElement.textContent).not.toContain('No hay traslados');
  });

  it('pide confirmación y no envía nada si se cancela', async () => {
    await listar([vitamina]);

    await pulsar(fixture, 'Recibir');
    expect(texto('dialog h2')).toBe('¿Recibir 10 unidades de Vitamina C?');
    expect(texto('dialog p')).toContain('Norte');
    await pulsar(fixture, 'Cancelar');

    http.expectNone(`${ruta}/4/recepcion`);
  });

  // HU-25 C1 y C2
  it('avisa lo que entró y desde dónde, y actualiza la lista', async () => {
    // Dados dos traslados enviados
    await listar([vitamina, suero]);

    // Cuando confirma la recepción del primero
    (await recibirElPrimero()).flush({ ...vitamina, estado: 'RECIBIDO' });
    await listar([suero]);

    // Entonces ve el aviso y solo queda el otro
    expect(texto('[role=status]')).toContain(
      'Entraron 10 unidades de Vitamina C al inventario de tu sucursal, desde Norte.',
    );
    expect(texto('tbody')).not.toContain('Vitamina C');
    expect(texto('tbody')).toContain('Suero oral');
  });

  it('un doble clic recibe una sola vez', async () => {
    await listar([vitamina]);
    await pulsar(fixture, 'Recibir');
    const confirmar: HTMLButtonElement =
      fixture.nativeElement.querySelector('dialog .boton-peligro');

    // Cuando pulsa dos veces antes de que la pantalla se actualice
    confirmar.click();
    confirmar.click();
    await fixture.whenStable();

    // Entonces sale una sola solicitud; expectOne falla si hay dos
    const recepcion = http.expectOne(`${ruta}/4/recepcion`);
    expect(fixture.nativeElement.querySelector('tbody button').disabled).toBe(true);
    recepcion.flush({ ...vitamina, estado: 'RECIBIDO' });
    await listar([]);
  });

  // HU-25 C3
  it('si ya no está enviado, muestra el mensaje y actualiza la lista', async () => {
    await listar([vitamina, suero]);
    const mensaje = 'Solo se puede recibir un traslado enviado. Este traslado está recibido.';

    (await recibirElPrimero()).flush(
      { codigo: 'ESTADO_TRASLADO_INVALIDO', mensaje, campos: {} },
      { status: 409, statusText: 'Conflict' },
    );
    await listar([suero]);

    expect(texto('[role=alert]')).toContain(mensaje);
    expect(texto('tbody')).not.toContain('Vitamina C');
  });

  // HU-25 C4 y los demás conflictos
  it.each([
    [
      'EXISTENCIA_INSUFICIENTE',
      'Existencia insuficiente de Vitamina C en la sucursal Norte. Unidades disponibles: 3.',
    ],
    [
      'DATO_DUPLICADO',
      'Tu sucursal ya tiene el lote VIT-01 de este producto con otro costo, vencimiento o proveedor.',
    ],
    ['CONFLICTO', 'Los datos chocan con otro registro. Revisa e inténtalo de nuevo.'],
  ])(
    'con el error %s muestra el mensaje y el traslado sigue en la lista',
    async (codigo, mensaje) => {
      await listar([vitamina]);

      (await recibirElPrimero()).flush(
        { codigo, mensaje, campos: {} },
        { status: 409, statusText: 'Conflict' },
      );
      await fixture.whenStable();

      expect(texto('[role=alert]')).toContain(mensaje);
      expect(texto('tbody tr')).toContain('Vitamina C');
      expect(texto('tbody tr')).toContain('Enviado');
      expect(fixture.nativeElement.querySelector('tbody button').disabled).toBe(false);
    },
  );

  it('vuelve a la página anterior al recibir el único traslado de la última', async () => {
    await listar([suero], 0, 2);
    await pulsar(fixture, 'Siguiente');
    await listar([vitamina], 1, 2);
    (await recibirElPrimero()).flush({ ...vitamina, estado: 'RECIBIDO' });

    await listar([], 1, 1);
    await listar([suero], 0, 1);

    expect(texto('tbody')).toContain('Suero oral');
  });
});
