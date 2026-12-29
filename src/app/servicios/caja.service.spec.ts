import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { environment } from '../../environments/environment';
import { CajaService, DatosTurno } from './caja.service';

const ABIERTO: DatosTurno = {
  fecha: '2026-12-28',
  estado: 'ABIERTO',
  totalVendido: null,
  efectivoDeclarado: null,
  diferencia: null,
  resultado: null,
};
const CERRADO: DatosTurno = {
  fecha: '2026-12-28',
  estado: 'CERRADO',
  totalVendido: 1000,
  efectivoDeclarado: 950,
  diferencia: -50,
  resultado: 'FALTANTE',
};

describe('CajaService', () => {
  let servicio: CajaService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(CajaService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('consulta el estado actual y representa los importes abiertos con null', () => {
    servicio.consultarTurno().subscribe((turno) => expect(turno).toEqual(ABIERTO));
    const solicitud = http.expectOne(`${environment.apiUrl}/caja/turno`);
    expect(solicitud.request.method).toBe('GET');
    solicitud.flush(ABIERTO);
  });

  it('envía únicamente el efectivo declarado y recibe el cierre persistido', () => {
    servicio
      .cerrarTurno({ efectivoDeclarado: 950.5 })
      .subscribe((turno) => expect(turno).toEqual(CERRADO));
    const solicitud = http.expectOne(`${environment.apiUrl}/caja/turno/cierre`);
    expect(solicitud.request.method).toBe('POST');
    expect(solicitud.request.body).toEqual({ efectivoDeclarado: 950.5 });
    expect(Object.keys(solicitud.request.body)).toEqual(['efectivoDeclarado']);
    solicitud.flush(CERRADO, { status: 201, statusText: 'Created' });
  });

  it('propaga el error de API sin convertirlo en una respuesta exitosa', () => {
    let codigo = '';
    servicio.consultarTurno().subscribe({
      error: (falla: { error: { codigo: string } }) => (codigo = falla.error.codigo),
    });
    http
      .expectOne(`${environment.apiUrl}/caja/turno`)
      .flush(
        { codigo: 'SESION_INVALIDA', mensaje: 'Sesión inválida.', campos: {} },
        { status: 401, statusText: 'Unauthorized' },
      );
    expect(codigo).toBe('SESION_INVALIDA');
  });
});
