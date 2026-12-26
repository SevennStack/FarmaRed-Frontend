import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { environment } from '../../../../environments/environment';
import { escribir, pulsar } from '../../../pruebas';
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

  async function agregar(cantidad: string): Promise<void> {
    escribir(pantalla, 'agregar-15', cantidad);
    await pulsar(pantalla, 'Agregar');
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    pantalla = TestBed.createComponent(NuevaVenta);
    pagina = pantalla.nativeElement;
    pantalla.detectChanges();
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
});
