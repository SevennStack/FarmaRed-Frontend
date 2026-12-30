import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../../environments/environment';
import { conSesion, elegir, enviar, errorEn, escribir } from '../../pruebas';
import { SolicitudTraslado } from './solicitud-traslado';

describe('SolicitudTraslado', () => {
  const ruta = `${environment.apiUrl}/traslados`;
  const amoxicilina = {
    id: 3,
    codigo: 'MED-001',
    nombre: 'Amoxicilina',
    presentacion: 'Caja de 21',
    precio: 20,
    categoria: 'Antibióticos',
    requiereReceta: false,
    existenciaMinima: 10,
    activo: true,
  };
  let fixture: ComponentFixture<SolicitudTraslado>;
  let http: HttpTestingController;

  // Dado un gerente de la sucursal Centro
  beforeEach(() => {
    sessionStorage.clear();
    conSesion('GERENTE');
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SolicitudTraslado);
  });

  afterEach(() => {
    http.verify();
    sessionStorage.clear();
  });

  const consultaDeProductos = () =>
    http.expectOne((solicitud) => solicitud.url === `${environment.apiUrl}/productos`);
  const consultaDeSucursales = () => http.expectOne(`${environment.apiUrl}/sucursales`);
  const consultaDeMisSolicitudes = () =>
    http.expectOne((solicitud) => solicitud.url === `${ruta}/mis-solicitudes`);
  const solicitudesVacias = () =>
    consultaDeMisSolicitudes().flush({
      contenido: [],
      totalElementos: 0,
      totalPaginas: 0,
      pagina: 0,
      tamanio: 10,
    });
  const texto = (selector: string): string =>
    fixture.nativeElement.querySelector(selector)?.textContent ?? '';

  async function llenar(origen = 'Norte', cantidad = '20'): Promise<void> {
    consultaDeSucursales().flush([
      { id: 1, nombre: 'Centro', direccion: 'Zona 1' },
      { id: 2, nombre: 'Norte', direccion: 'Zona 2' },
    ]);
    consultaDeProductos().flush([
      amoxicilina,
      { ...amoxicilina, id: 4, codigo: 'MED-002', nombre: 'Descontinuado', activo: false },
    ]);
    solicitudesVacias();
    await fixture.whenStable();
    elegir(fixture, 'origenId', origen);
    elegir(fixture, 'productoId', 'MED-001 - Amoxicilina');
    escribir(fixture, 'cantidad', cantidad);
    await fixture.whenStable();
  }

  // HU-22 C1
  it('avisa que el traslado quedó solicitado y limpia el formulario', async () => {
    await llenar();

    // Cuando solicita el traslado
    await enviar(fixture);
    const solicitud = http.expectOne({ url: ruta, method: 'POST' });

    // Entonces se envía sin el destino
    expect(solicitud.request.body).toEqual({ origenId: 2, productoId: 3, cantidad: 20 });
    solicitud.flush(
      {
        id: 6,
        productoId: 3,
        producto: 'Amoxicilina',
        origenId: 2,
        origen: 'Norte',
        destinoId: 1,
        destino: 'Centro',
        cantidad: 20,
        estado: 'SOLICITADO',
      },
      { status: 201, statusText: 'Created' },
    );
    solicitudesVacias();
    await fixture.whenStable();

    // Y ve el aviso con el formulario listo para otra solicitud
    expect(texto('[role=status]')).toContain(
      'El traslado quedó solicitado: 20 unidades de Amoxicilina, de Norte a Centro.',
    );
    expect(fixture.nativeElement.querySelector('#cantidad').value).toBe('');
    expect(fixture.nativeElement.querySelector('#origenId').selectedIndex).toBe(0);
    expect(fixture.nativeElement.querySelector('#productoId').selectedIndex).toBe(0);
    expect(fixture.nativeElement.querySelector('button[type=submit]').disabled).toBe(false);
  });

  // HU-22 C2
  it('muestra la existencia del origen si la cantidad la supera', async () => {
    await llenar();
    const mensaje =
      'Existencia insuficiente de Amoxicilina en la sucursal Norte. Unidades disponibles: 10.';

    // Cuando la API rechaza la cantidad
    await enviar(fixture);
    http
      .expectOne({ url: ruta, method: 'POST' })
      .flush(
        { codigo: 'EXISTENCIA_INSUFICIENTE', mensaje, campos: {} },
        { status: 409, statusText: 'Conflict' },
      );
    await fixture.whenStable();

    // Entonces ve su mensaje y conserva lo que escribió
    expect(texto('[role=alert]')).toContain(mensaje);
    expect(texto('[role=status]')).not.toContain('El traslado quedó solicitado');
    expect(fixture.nativeElement.querySelector('#cantidad').value).toBe('20');
    expect(fixture.nativeElement.querySelector('button[type=submit]').disabled).toBe(false);
  });

  // HU-22 C3
  it('indica que el origen y el destino deben ser distintos', async () => {
    // Dado que eligió su propia sucursal
    await llenar('Centro');
    const mensaje = 'El origen y el destino deben ser distintos.';

    // Cuando la API rechaza el origen
    await enviar(fixture);
    const solicitud = http.expectOne({ url: ruta, method: 'POST' });
    expect(solicitud.request.body.origenId).toBe(1);
    solicitud.flush(
      { codigo: 'DATO_INVALIDO', mensaje, campos: { origenId: mensaje } },
      { status: 400, statusText: 'Bad Request' },
    );
    await fixture.whenStable();

    // Entonces ve el mensaje arriba y en el campo
    expect(texto('[role=alert]')).toContain(mensaje);
    expect(errorEn(fixture, 'origenId')).toContain(mensaje);
  });

  it.each(['0', '-5', '2.5', 'abc'])('no envía la cantidad %s', async (cantidad) => {
    await llenar('Norte', cantidad);

    await enviar(fixture);

    http.expectNone(ruta);
    expect(errorEn(fixture, 'cantidad')).toContain('entero mayor que cero');
  });

  it('pide los tres campos', async () => {
    consultaDeSucursales().flush([]);
    consultaDeProductos().flush([]);
    solicitudesVacias();
    await fixture.whenStable();

    await enviar(fixture);

    http.expectNone(ruta);
    expect(errorEn(fixture, 'origenId')).toContain('Elige la sucursal');
    expect(errorEn(fixture, 'productoId')).toContain('Elige el producto');
    expect(errorEn(fixture, 'cantidad')).toContain('obligatorio');
  });

  it('muestra el destino y ofrece solo productos activos', async () => {
    await llenar();

    expect(texto('app-vitrina')).toContain('Centro');
    expect(texto('#productoId')).toContain('Amoxicilina');
    expect(texto('#productoId')).not.toContain('Descontinuado');
  });

  it('muestra mis solicitudes con el origen, estado y motivo de rechazo', async () => {
    consultaDeSucursales().flush([]);
    consultaDeProductos().flush([]);
    consultaDeMisSolicitudes().flush({
      contenido: [
        {
          id: 6,
          productoId: 3,
          producto: 'Amoxicilina',
          origenId: 2,
          origen: 'Norte',
          destinoId: 1,
          destino: 'Centro',
          cantidad: 20,
          estado: 'RECHAZADO',
          motivoRechazo: 'No hay existencia suficiente',
        },
      ],
      totalElementos: 1,
      totalPaginas: 1,
      pagina: 0,
      tamanio: 10,
    });
    await fixture.whenStable();

    const fila = texto('#titulo-mis-solicitudes + .tabla');
    expect(fila).toContain('Norte');
    expect(fila).toContain('Rechazado');
    expect(fila).toContain('No hay existencia suficiente');
  });

  it('muestra el mensaje de la API si no puede consultar las listas', async () => {
    const mensaje = 'Tu rol no permite hacer esta operación.';
    const rechazo = { codigo: 'OPERACION_NO_PERMITIDA', mensaje, campos: {} };

    consultaDeSucursales().flush(rechazo, { status: 403, statusText: 'Forbidden' });
    consultaDeProductos().flush(rechazo, { status: 403, statusText: 'Forbidden' });
    consultaDeMisSolicitudes().flush(rechazo, { status: 403, statusText: 'Forbidden' });
    await fixture.whenStable();

    expect(texto('[role=alert]')).toContain(mensaje);
  });
});
