import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../environments/environment';
import { VentasService } from './ventas.service';

describe('VentasService', () => {
  let servicio: VentasService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(VentasService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('consulta la primera página y omite los filtros vacíos', () => {
    servicio.consultar().subscribe();
    const solicitud = http.expectOne(`${environment.apiUrl}/ventas?pagina=0&tamanio=10`);

    expect(solicitud.request.method).toBe('GET');
    expect(solicitud.request.params.has('id')).toBe(false);
    expect(solicitud.request.params.has('fecha')).toBe(false);
    expect(solicitud.request.params.has('estado')).toBe(false);
    solicitud.flush({ contenido: [], totalElementos: 0, totalPaginas: 0, pagina: 0, tamanio: 10 });
  });

  it('envía filtros combinados y la página solicitada', () => {
    servicio
      .consultar({ id: 24, fecha: '2026-12-27', estado: 'ANULADA', pagina: 2, tamanio: 10 })
      .subscribe();
    const solicitud = http.expectOne((req) => req.url === `${environment.apiUrl}/ventas`);

    expect(solicitud.request.params.get('id')).toBe('24');
    expect(solicitud.request.params.get('fecha')).toBe('2026-12-27');
    expect(solicitud.request.params.get('estado')).toBe('ANULADA');
    expect(solicitud.request.params.get('pagina')).toBe('2');
    solicitud.flush({ contenido: [], totalElementos: 0, totalPaginas: 0, pagina: 2, tamanio: 10 });
  });

  it.each([
    ['ID', { id: 24 }, 'id', '24'],
    ['fecha', { fecha: '2026-12-27' }, 'fecha', '2026-12-27'],
    ['estado', { estado: 'REGISTRADA' as const }, 'estado', 'REGISTRADA'],
  ])('envía el filtro opcional de %s', (_nombre, filtros, parametro, valor) => {
    servicio.consultar(filtros).subscribe();
    const solicitud = http.expectOne((req) => req.url === `${environment.apiUrl}/ventas`);
    expect(solicitud.request.params.get(parametro)).toBe(valor);
    solicitud.flush({ contenido: [], totalElementos: 0, totalPaginas: 0, pagina: 0, tamanio: 10 });
  });

  it('envía solo el motivo al endpoint de anulación', () => {
    servicio.anular(24, { motivo: 'Error de registro' }).subscribe();
    const solicitud = http.expectOne(`${environment.apiUrl}/ventas/24/anulacion`);

    expect(solicitud.request.method).toBe('POST');
    expect(solicitud.request.body).toEqual({ motivo: 'Error de registro' });
    solicitud.flush({
      ventaId: 24,
      estado: 'ANULADA',
      motivo: 'Error de registro',
      fechaAnulacion: '2026-12-27T10:30:00',
      gerenteId: 5,
      gerente: 'Gerente Centro',
    });
  });

  it('conserva las solicitudes existentes del cajero', () => {
    servicio.buscarProductos('para').subscribe();
    const productos = http.expectOne(`${environment.apiUrl}/ventas/productos?texto=para`);
    expect(productos.request.method).toBe('GET');
    productos.flush([]);

    servicio
      .confirmar({ lineas: [{ productoId: 3, cantidad: 2 }], clienteAfiliado: false })
      .subscribe();
    const confirmar = http.expectOne(`${environment.apiUrl}/ventas`);
    expect(confirmar.request.method).toBe('POST');
    confirmar.flush({
      id: 12,
      fechaHora: '2026-12-27T10:30:00',
      subtotal: 24,
      descuento: 0,
      total: 24,
    });
  });
});
