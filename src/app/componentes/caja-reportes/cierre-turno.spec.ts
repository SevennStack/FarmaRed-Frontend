import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { environment } from '../../../environments/environment';
import { escribir, conSesion } from '../../pruebas';
import { DatosTurno } from '../../servicios/caja.service';
import { CierreTurno } from './cierre-turno';

const ABIERTO: DatosTurno = {
  fecha: '2026-12-28',
  estado: 'ABIERTO',
  totalVendido: null,
  efectivoDeclarado: null,
  diferencia: null,
  resultado: null,
};
const CUADRADO: DatosTurno = {
  fecha: '2026-12-28',
  estado: 'CERRADO',
  totalVendido: 1000,
  efectivoDeclarado: 1000,
  diferencia: 0,
  resultado: 'CUADRADA',
};
const FALTANTE: DatosTurno = {
  ...CUADRADO,
  efectivoDeclarado: 950,
  diferencia: -50,
  resultado: 'FALTANTE',
};
const SOBRANTE: DatosTurno = {
  ...CUADRADO,
  efectivoDeclarado: 1050,
  diferencia: 50,
  resultado: 'SOBRANTE',
};

describe('CierreTurno', () => {
  let pantalla: ComponentFixture<CierreTurno>;
  let http: HttpTestingController;
  let pagina: HTMLElement;

  function consultarInicial(turno: DatosTurno = ABIERTO): void {
    http.expectOne(`${environment.apiUrl}/caja/turno`).flush(turno);
    pantalla.detectChanges();
  }

  function boton(texto: string): HTMLButtonElement {
    return [...pagina.querySelectorAll('button')].find(
      (elemento) => elemento.textContent?.trim() === texto,
    )!;
  }

  beforeEach(() => {
    conSesion('CAJERO');
    HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function () {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    pantalla = TestBed.createComponent(CierreTurno);
    pagina = pantalla.nativeElement;
    pantalla.detectChanges();
  });
  afterEach(() => http.verify());

  it('muestra carga y luego el turno abierto sin total vendido', () => {
    expect(pagina.textContent).toContain('Consultando el estado del turno');
    consultarInicial();
    expect(pagina.textContent).toContain('Turno abierto');
    expect(pagina.textContent).toContain('Juan Pérez');
    expect(pagina.textContent).toContain('Centro');
    expect(pagina.textContent).toContain('28/12/2026');
    expect(pagina.textContent).not.toContain('Total vendido');
    expect((pagina.querySelector('#efectivo-declarado') as HTMLInputElement).value).toBe('');
    expect(boton('Cerrar turno').disabled).toBe(true);
  });

  it('cuando el GET inicial ya está cerrado muestra solo el resultado persistido', () => {
    http.expectOne(`${environment.apiUrl}/caja/turno`).flush(FALTANTE);
    pantalla.detectChanges();
    expect(pagina.textContent).toContain('Turno cerrado');
    expect(pagina.textContent).toContain('Este cierre ya estaba registrado.');
    expect(pagina.textContent).toContain('Total vendido');
    expect(pagina.querySelector('#efectivo-declarado')).toBeNull();
  });

  it.each(['', ' ', '-1', '1.001', '1e3', '100000000.00', 'abc', 'Infinity'])(
    'rechaza el efectivo inválido %s',
    (monto) => {
      consultarInicial();
      escribir(pantalla, 'efectivo-declarado', monto);
      pantalla.detectChanges();
      expect(boton('Cerrar turno').disabled).toBe(true);
      http.expectNone(`${environment.apiUrl}/caja/turno/cierre`);
    },
  );

  it.each(['0', '0.00', '0.01', '950', '950.5', '950.50', '1000.00', '99999999.99'])(
    'acepta el formato monetario %s',
    (monto) => {
      consultarInicial();
      escribir(pantalla, 'efectivo-declarado', monto);
      pantalla.detectChanges();
      expect(boton('Cerrar turno').disabled).toBe(false);
    },
  );

  it('abre el diálogo sin POST, conserva el monto al cancelar y cierra solo al confirmar', () => {
    consultarInicial();
    escribir(pantalla, 'efectivo-declarado', '950.50');
    pantalla.detectChanges();
    boton('Cerrar turno').click();
    pantalla.detectChanges();
    expect(pagina.querySelector('dialog')?.hasAttribute('open')).toBe(true);
    expect(pagina.querySelector('dialog')?.textContent).toContain('Q950.50');
    http.expectNone(`${environment.apiUrl}/caja/turno/cierre`);
    boton('Cancelar').click();
    pantalla.detectChanges();
    expect((pagina.querySelector('#efectivo-declarado') as HTMLInputElement).value).toBe('950.50');
    expect(pagina.querySelector('dialog')?.hasAttribute('open')).toBe(false);
  });

  it.each([
    ['cuadrada', CUADRADO, 'Caja cuadrada'],
    ['faltante', FALTANTE, 'Faltante de Q50.00'],
    ['sobrante', SOBRANTE, 'Sobrante de Q50.00'],
  ] as const)(
    'confirma cierre y presenta el resultado %s del backend',
    (_nombre, cierre, texto) => {
      consultarInicial();
      escribir(pantalla, 'efectivo-declarado', String(cierre.efectivoDeclarado));
      pantalla.detectChanges();
      boton('Cerrar turno').click();
      pantalla.detectChanges();
      boton('Confirmar cierre').click();
      const solicitud = http.expectOne(`${environment.apiUrl}/caja/turno/cierre`);
      expect(solicitud.request.body).toEqual({ efectivoDeclarado: cierre.efectivoDeclarado });
      solicitud.flush(cierre, { status: 201, statusText: 'Created' });
      pantalla.detectChanges();
      expect(pagina.textContent).toContain('Turno cerrado');
      expect(pagina.textContent).toContain(texto);
      expect(pagina.textContent).not.toContain('Este cierre ya estaba registrado');
      expect(pagina.textContent).toContain(
        cierre.diferencia! < 0 ? '−Q50.00' : cierre.diferencia! > 0 ? '+Q50.00' : '+Q0.00',
      );
      expect(pagina.querySelector('#efectivo-declarado')).toBeNull();
    },
  );

  it('consulta el cierre previamente persistido y permite reintentar si falla la carga', () => {
    http
      .expectOne(`${environment.apiUrl}/caja/turno`)
      .flush(
        { codigo: 'SIN_CONEXION', mensaje: 'Servidor no disponible.', campos: {} },
        { status: 503, statusText: 'Unavailable' },
      );
    pantalla.detectChanges();
    expect(pagina.textContent).toContain('Servidor no disponible');
    boton('Reintentar consulta').click();
    http.expectOne(`${environment.apiUrl}/caja/turno`).flush(FALTANTE);
    pantalla.detectChanges();
    expect(pagina.textContent).toContain('Este cierre ya estaba registrado.');
    expect(pagina.textContent).toContain('Faltante de Q50.00');
  });

  it('recupera el estado tras un conflicto duplicado sin reemplazar el cierre', () => {
    consultarInicial();
    escribir(pantalla, 'efectivo-declarado', '950');
    pantalla.detectChanges();
    boton('Cerrar turno').click();
    pantalla.detectChanges();
    boton('Confirmar cierre').click();
    http.expectOne(`${environment.apiUrl}/caja/turno/cierre`).flush(
      {
        codigo: 'CIERRE_TURNO_DUPLICADO',
        mensaje: 'Ya existe un cierre para esta fecha.',
        campos: {},
      },
      { status: 409, statusText: 'Conflict' },
    );
    http.expectOne(`${environment.apiUrl}/caja/turno`).flush(FALTANTE);
    pantalla.detectChanges();
    expect(pagina.textContent).toContain('Ya existe un cierre para esta fecha');
    expect(pagina.textContent).toContain('Q950.00');
    expect(pagina.textContent).not.toContain('Cerrar turno');
  });

  it('distingue el total diario fuera de rango de un cierre duplicado', () => {
    consultarInicial();
    escribir(pantalla, 'efectivo-declarado', '0');
    pantalla.detectChanges();
    boton('Cerrar turno').click();
    pantalla.detectChanges();
    boton('Confirmar cierre').click();
    http.expectOne(`${environment.apiUrl}/caja/turno/cierre`).flush(
      {
        codigo: 'TOTAL_VENDIDO_FUERA_DE_RANGO',
        mensaje: 'El total vendido supera el límite monetario.',
        campos: {},
      },
      { status: 409, statusText: 'Conflict' },
    );
    pantalla.detectChanges();
    expect(pagina.textContent).toContain('El total vendido supera el límite monetario');
    http.expectNone(`${environment.apiUrl}/caja/turno`);
  });

  it('verifica el turno tras un resultado de red incierto y no reenvía el POST', () => {
    consultarInicial();
    escribir(pantalla, 'efectivo-declarado', '950');
    pantalla.detectChanges();
    boton('Cerrar turno').click();
    pantalla.detectChanges();
    boton('Confirmar cierre').click();
    http.expectOne(`${environment.apiUrl}/caja/turno/cierre`).error(new ProgressEvent('error'));
    http.expectOne(`${environment.apiUrl}/caja/turno`).flush(ABIERTO);
    pantalla.detectChanges();
    expect(pagina.textContent).toContain('El turno sigue abierto');
    expect(boton('Cerrar turno').disabled).toBe(false);
    http.expectNone(`${environment.apiUrl}/caja/turno/cierre`);
  });

  it('si no puede verificar el resultado de red, bloquea un nuevo cierre hasta actualizar', () => {
    consultarInicial();
    escribir(pantalla, 'efectivo-declarado', '950');
    pantalla.detectChanges();
    boton('Cerrar turno').click();
    pantalla.detectChanges();
    boton('Confirmar cierre').click();
    http.expectOne(`${environment.apiUrl}/caja/turno/cierre`).error(new ProgressEvent('error'));
    http.expectOne(`${environment.apiUrl}/caja/turno`).error(new ProgressEvent('error'));
    pantalla.detectChanges();
    expect(boton('Cerrar turno').disabled).toBe(true);
    expect(pagina.textContent).toContain('No se pudo verificar el resultado');
    boton('Verificar estado del turno').click();
    http.expectOne(`${environment.apiUrl}/caja/turno`).flush(ABIERTO);
    pantalla.detectChanges();
    expect(boton('Cerrar turno').disabled).toBe(false);
  });
});
