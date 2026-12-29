import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { environment } from '../../../../environments/environment';
import { escribir, pulsar, simularDialogos } from '../../../pruebas';
import { ProductoParaVenta } from '../../../servicios/ventas.service';
import { NuevaVenta } from './nueva-venta';

const PRODUCTO: ProductoParaVenta = {
  id: 15,
  codigo: 'AMO-01',
  nombre: 'Amoxicilina',
  presentacion: '500 mg',
  precio: 20,
  requiereReceta: true,
  existencia: 5,
};

describe('NuevaVenta', () => {
  let pantalla: ComponentFixture<NuevaVenta>;
  let http: HttpTestingController;
  let pagina: HTMLElement;

  function responderBusqueda(texto: string, productos: ProductoParaVenta[]): void {
    http
      .expectOne(
        ({ url, params, method }) =>
          url === `${environment.apiUrl}/ventas/productos` &&
          params.get('texto') === texto &&
          method === 'GET',
      )
      .flush(productos);
    pantalla.detectChanges();
  }

  function responderTurnoAbierto(): void {
    http.expectOne(`${environment.apiUrl}/caja/turno`).flush({
      fecha: '2026-12-28',
      estado: 'ABIERTO',
      totalVendido: null,
      efectivoDeclarado: null,
      diferencia: null,
      resultado: null,
    });
    pantalla.detectChanges();
  }

  async function agregar(cantidad: string): Promise<void> {
    escribir(pantalla, 'agregar-15', cantidad);
    await pulsar(pantalla, 'Agregar');
  }

  async function prepararVentaSinReceta(): Promise<void> {
    await pulsar(pantalla, 'Buscar');
    responderBusqueda('', [{ ...PRODUCTO, requiereReceta: false }]);
    await agregar('3');
  }

  async function marcarAfiliacion(): Promise<void> {
    const afiliado = pagina.querySelector<HTMLInputElement>('#cliente-afiliado')!;
    afiliado.checked = true;
    afiliado.dispatchEvent(new Event('change'));
    await pantalla.whenStable();
    pantalla.detectChanges();
  }

  function botonConfirmar(): HTMLButtonElement {
    return [...pagina.querySelectorAll('button')].find((boton) =>
      /Confirmar venta en efectivo|Registrando venta/.test(boton.textContent ?? ''),
    )!;
  }

  beforeEach(() => {
    simularDialogos();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    pantalla = TestBed.createComponent(NuevaVenta);
    pagina = pantalla.nativeElement;
    pantalla.detectChanges();
    responderTurnoAbierto();
    responderBusqueda('', [PRODUCTO]);
  });

  afterEach(() => http.verify());

  it.each(['AMO-01', 'amoxicilina'])(
    'busca %s y muestra precio, existencia y receta',
    async (texto) => {
      escribir(pantalla, 'buscar-producto', texto);
      await pulsar(pantalla, 'Buscar');
      responderBusqueda(texto, [PRODUCTO]);

      const fila = pagina.querySelector('table tbody tr')!.textContent;
      expect(fila).toContain('Amoxicilina');
      expect(fila).toContain('Q20.00');
      expect(fila).toContain('5');
      expect(fila).toContain('Requiere receta');
    },
  );

  it('agrega tres unidades de Q20.00 y muestra un subtotal de Q60.00', async () => {
    await agregar('3');

    expect(pagina.querySelector('#editar-15')).toHaveProperty('value', '3');
    expect(pagina.querySelector('.subtotal')?.textContent).toContain('Q60.00');
  });

  it('rechaza seis unidades cuando solo hay cinco disponibles', async () => {
    await agregar('6');

    expect(pagina.querySelector('[role="alert"]')?.textContent).toContain('5 unidades disponibles');
    expect(pagina.textContent).toContain('El carrito está vacío');
  });

  it('controla el total por producto y conserva la línea si una adición o edición supera el stock', async () => {
    await agregar('3');
    await agregar('2');
    await agregar('1');
    expect(pagina.querySelector('[role="alert"]')?.textContent).toContain('5 unidades disponibles');
    expect(pagina.querySelector('.subtotal')?.textContent).toContain('Q100.00');

    escribir(pantalla, 'editar-15', '6');
    await pulsar(pantalla, 'Actualizar');
    expect(pagina.querySelector('.subtotal')?.textContent).toContain('Q100.00');

    escribir(pantalla, 'editar-15', '2');
    await pulsar(pantalla, 'Actualizar');
    expect(pagina.querySelector('.subtotal')?.textContent).toContain('Q40.00');
    await pulsar(pantalla, 'Quitar');
    expect(pagina.textContent).toContain('El carrito está vacío');
  });

  it.each(['0', '-2', '1.5', ''])('rechaza una cantidad no válida (%s)', async (cantidad) => {
    await agregar(cantidad);

    expect(pagina.querySelector('[role="alert"]')?.textContent).toContain('entero mayor que cero');
    expect(pagina.textContent).toContain('El carrito está vacío');
  });

  it('confirma en efectivo una sola vez, muestra el total registrado y actualiza existencias', async () => {
    await prepararVentaSinReceta();

    expect(pagina.querySelector('.descuento')?.textContent).toContain('Q0.00');
    expect(pagina.querySelector('.total')?.textContent).toContain('Q60.00');
    await pulsar(pantalla, 'Confirmar venta en efectivo');
    expect(botonConfirmar().disabled).toBe(true);
    botonConfirmar().click();
    const venta = http.expectOne({ method: 'POST', url: `${environment.apiUrl}/ventas` });
    expect(venta.request.body).toEqual({
      lineas: [{ productoId: 15, cantidad: 3 }],
      clienteAfiliado: false,
    });
    venta.flush({
      id: 41,
      fechaHora: '2026-12-26T09:00:00',
      subtotal: 60,
      descuento: 0,
      total: 60,
    });
    responderBusqueda('', [{ ...PRODUCTO, requiereReceta: false, existencia: 2 }]);

    expect(pagina.textContent).toContain(
      'Venta #41 registrada. Subtotal Q60.00. Descuento Q0.00. Total Q60.00.',
    );
    expect(pagina.textContent).toContain('El carrito está vacío');
    expect(pagina.querySelector('table tbody tr')?.textContent).toContain('2');
  });

  it('pregunta antes de registrar una tarjeta nueva y confirma la venta solo con aceptación', async () => {
    await prepararVentaSinReceta();
    await marcarAfiliacion();
    escribir(pantalla, 'numero-tarjeta', ' TARJETA-01 ');

    expect(pagina.querySelector('.subtotal')?.textContent).toContain('Q60.00');
    expect(pagina.querySelector('.descuento')?.textContent).toContain('Q6.00');
    expect(pagina.querySelector('.total')?.textContent).toContain('Q54.00');

    await pulsar(pantalla, 'Confirmar venta en efectivo');
    const intentoInicial = http.expectOne({ method: 'POST', url: `${environment.apiUrl}/ventas` });
    expect(intentoInicial.request.body).toEqual({
      lineas: [{ productoId: 15, cantidad: 3 }],
      clienteAfiliado: true,
      numeroTarjeta: 'TARJETA-01',
    });
    intentoInicial.flush(
      {
        codigo: 'TARJETA_NO_REGISTRADA',
        mensaje: 'La tarjeta de afiliación no está registrada.',
        campos: {},
      },
      { status: 409, statusText: 'Conflict' },
    );
    await pantalla.whenStable();
    pantalla.detectChanges();

    expect(pagina.querySelector('dialog')?.textContent).toContain('no está registrada');
    expect(pagina.querySelector('dialog')?.textContent).toContain('tarjeta activa de afiliado');
    expect(pagina.querySelector('#editar-15')).toHaveProperty('value', '3');

    await pulsar(pantalla, 'Registrar y continuar');
    const venta = http.expectOne({ method: 'POST', url: `${environment.apiUrl}/ventas` });
    expect(venta.request.body).toEqual({
      lineas: [{ productoId: 15, cantidad: 3 }],
      clienteAfiliado: true,
      numeroTarjeta: 'TARJETA-01',
      registrarTarjetaNueva: true,
    });
    venta.flush({
      id: 42,
      fechaHora: '2026-12-26T09:00:00',
      subtotal: 60,
      descuento: 6,
      total: 54,
    });
    responderBusqueda('', []);

    expect(pagina.textContent).toContain(
      'Venta #42 registrada. Subtotal Q60.00. Descuento Q6.00. Total Q54.00.',
    );
  });

  it('si se rechaza registrar una tarjeta desconocida, conserva el carrito y no reintenta la venta', async () => {
    await prepararVentaSinReceta();
    await marcarAfiliacion();
    escribir(pantalla, 'numero-tarjeta', 'TARJETA-NUEVA');

    await pulsar(pantalla, 'Confirmar venta en efectivo');
    http
      .expectOne({ method: 'POST', url: `${environment.apiUrl}/ventas` })
      .flush(
        { codigo: 'TARJETA_NO_REGISTRADA', mensaje: 'Tarjeta no registrada.', campos: {} },
        { status: 409, statusText: 'Conflict' },
      );
    await pantalla.whenStable();
    pantalla.detectChanges();

    await pulsar(pantalla, 'Cancelar');

    expect(pagina.querySelector('[role="alert"]')?.textContent).toContain(
      'No se registró la tarjeta ni se confirmó la venta.',
    );
    expect(pagina.querySelector('#editar-15')).toHaveProperty('value', '3');
    http.expectNone({ method: 'POST', url: `${environment.apiUrl}/ventas` });
  });

  it('rechaza la confirmación de afiliación cuando falta el número de tarjeta', async () => {
    await prepararVentaSinReceta();
    await marcarAfiliacion();

    await pulsar(pantalla, 'Confirmar venta en efectivo');

    expect(pagina.querySelector('[role="alert"]')?.textContent).toContain(
      'Escribe el número de tarjeta.',
    );
    http.expectNone({ method: 'POST', url: `${environment.apiUrl}/ventas` });
    expect(pagina.querySelector('#editar-15')).toHaveProperty('value', '3');
  });

  it('conserva el carrito cuando otra venta redujo la existencia', async () => {
    await prepararVentaSinReceta();

    await pulsar(pantalla, 'Confirmar venta en efectivo');
    http
      .expectOne({ method: 'POST', url: `${environment.apiUrl}/ventas` })
      .flush(
        { codigo: 'EXISTENCIA_INSUFICIENTE', mensaje: 'Unidades disponibles: 2.', campos: {} },
        { status: 409, statusText: 'Conflict' },
      );
    responderBusqueda('', [{ ...PRODUCTO, requiereReceta: false, existencia: 2 }]);

    expect(pagina.querySelector('[role="alert"]')?.textContent).toContain(
      'Unidades disponibles: 2.',
    );
    expect(pagina.querySelector('#editar-15')).toHaveProperty('value', '3');
    expect(pagina.querySelector('.subtotal')?.textContent).toContain('Q60.00');
    expect(botonConfirmar().disabled).toBe(false);
  });

  it('muestra el rechazo por lotes vencidos y actualiza la búsqueda de productos', async () => {
    await prepararVentaSinReceta();

    await pulsar(pantalla, 'Confirmar venta en efectivo');
    http.expectOne({ method: 'POST', url: `${environment.apiUrl}/ventas` }).flush(
      {
        codigo: 'LOTES_VENCIDOS',
        mensaje: 'Solo hay lotes vencidos para Amoxicilina.',
        campos: {},
      },
      { status: 409, statusText: 'Conflict' },
    );
    responderBusqueda('', []);

    expect(pagina.querySelector('[role="alert"]')?.textContent).toContain(
      'Solo hay lotes vencidos para Amoxicilina.',
    );
    expect(pagina.querySelector('#editar-15')).toHaveProperty('value', '3');
    expect(botonConfirmar().disabled).toBe(false);
  });

  it('muestra los campos de receta cuando el carrito contiene un producto que la requiere', async () => {
    await agregar('1');

    expect(pagina.querySelector('#numero-colegiado')).not.toBeNull();
    expect(pagina.querySelector('#nombre-paciente')).not.toBeNull();
    expect(botonConfirmar().disabled).toBe(false);
  });

  it('envía y limpia los datos de receta cuando se registra la venta', async () => {
    await agregar('1');
    escribir(pantalla, 'numero-colegiado', ' 12345 ');
    escribir(pantalla, 'nombre-paciente', ' Ana López ');

    await pulsar(pantalla, 'Confirmar venta en efectivo');
    const solicitud = http.expectOne({ method: 'POST', url: `${environment.apiUrl}/ventas` });
    expect(solicitud.request.body).toEqual({
      lineas: [{ productoId: 15, cantidad: 1 }],
      clienteAfiliado: false,
      numeroColegiado: '12345',
      nombrePaciente: 'Ana López',
    });
    solicitud.flush({
      id: 41,
      fechaHora: '2026-12-26T09:00:00',
      subtotal: 20,
      descuento: 0,
      total: 20,
    });
    responderBusqueda('', []);

    expect(pagina.textContent).toContain(
      'Venta #41 registrada. Subtotal Q20.00. Descuento Q0.00. Total Q20.00.',
    );
    expect(pagina.textContent).toContain('El carrito está vacío');
  });

  it.each([
    ['', 'Ana López', 'Escribe el número de colegiado.'],
    ['12345', '  ', 'Escribe el nombre del paciente.'],
  ])('indica el dato de receta que falta', async (numero, paciente, mensaje) => {
    await agregar('1');
    escribir(pantalla, 'numero-colegiado', numero);
    escribir(pantalla, 'nombre-paciente', paciente);

    await pulsar(pantalla, 'Confirmar venta en efectivo');

    expect(pagina.querySelector('[role="alert"]')?.textContent).toContain(mensaje);
    http.expectNone({ method: 'POST', url: `${environment.apiUrl}/ventas` });
    expect(pagina.querySelector('#editar-15')).toHaveProperty('value', '1');
  });

  it('bloquea la confirmación con el carrito vacío', async () => {
    expect(botonConfirmar().disabled).toBe(true);
  });

  it('si el estado se actualiza a cerrado impide preparar el carrito y enlaza al cierre', async () => {
    // Se vuelve a consultar para reflejar el cierre hecho en otra pestaña.
    await pulsar(pantalla, 'Actualizar estado');
    http.expectOne(`${environment.apiUrl}/caja/turno`).flush({
      fecha: '2026-12-28',
      estado: 'CERRADO',
      totalVendido: 100,
      efectivoDeclarado: 100,
      diferencia: 0,
      resultado: 'CUADRADA',
    });
    pantalla.detectChanges();

    expect(pagina.textContent).toContain('El turno está cerrado');
    expect(pagina.querySelector('a[href="/cierre-turno"]')).not.toBeNull();
    expect(pagina.querySelector('#buscar-producto')).toBeNull();
    expect(pagina.querySelector('table')).toBeNull();
    http.expectNone(`${environment.apiUrl}/ventas/productos`);
  });

  it('al recibir TURNO_CERRADO al confirmar bloquea la venta y no repite el POST', async () => {
    await prepararVentaSinReceta();
    await pulsar(pantalla, 'Confirmar venta en efectivo');
    http
      .expectOne({ method: 'POST', url: `${environment.apiUrl}/ventas` })
      .flush(
        { codigo: 'TURNO_CERRADO', mensaje: 'El turno está cerrado.', campos: {} },
        { status: 409, statusText: 'Conflict' },
      );
    pantalla.detectChanges();

    expect(pagina.textContent).toContain('El turno está cerrado');
    expect(pagina.querySelector('a[href="/cierre-turno"]')).not.toBeNull();
    expect(pagina.querySelector('#editar-15')).toBeNull();
    http.expectNone({ method: 'POST', url: `${environment.apiUrl}/ventas` });
  });
});
