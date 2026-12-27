import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { EstadoVenta, PaginaVentas, VentaConsultada } from '../../servicios/ventas.service';
import { Ventas } from './ventas';

describe('Ventas', () => {
  const abrirModalOriginal = HTMLDialogElement.prototype.showModal;
  const cerrarModalOriginal = HTMLDialogElement.prototype.close;
  const registrada: VentaConsultada = {
    id: 41,
    fechaHora: '2026-12-27T09:15:00',
    cajero: 'Cajero Centro',
    total: 125.5,
    estado: 'REGISTRADA',
    anulacion: null,
  };
  const anulada: VentaConsultada = {
    id: 40,
    fechaHora: '2026-12-27T08:10:00',
    cajero: 'Cajero Norte',
    total: 80,
    estado: 'ANULADA',
    anulacion: {
      ventaId: 40,
      estado: 'ANULADA',
      motivo: 'Producto equivocado',
      fechaAnulacion: '2026-12-27T08:20:00',
      gerenteId: 7,
      gerente: 'Gerente Centro',
    },
  };

  function pagina(
    contenido: VentaConsultada[],
    total = contenido.length,
    paginas = 1,
    numero = 0,
  ): PaginaVentas {
    return { contenido, totalElementos: total, totalPaginas: paginas, pagina: numero, tamanio: 10 };
  }

  function abrir(contenido: VentaConsultada[] = [registrada, anulada]) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(Ventas);
    const http = TestBed.inject(HttpTestingController);
    const consulta = http.expectOne((req) => req.url === `${environment.apiUrl}/ventas`);
    expect(consulta.request.params.get('pagina')).toBe('0');
    expect(consulta.request.params.get('tamanio')).toBe('10');
    consulta.flush(pagina(contenido));
    fixture.detectChanges();
    return { fixture, http, componente: fixture.componentInstance };
  }

  function controles(componente: Ventas) {
    return componente as unknown as {
      idFiltro: { set(valor: string): void };
      fechaFiltro: { set(valor: string): void };
      estadoFiltro: { set(valor: EstadoVenta | ''): void };
      motivo: { set(valor: string): void };
      consultar(): void;
      cambiarPagina(pagina: number): void;
      abrirAnulacion(venta: VentaConsultada, evento: Event): void;
      abrirAuditoria(venta: VentaConsultada, evento: Event): void;
      confirmarAnulacion(): void;
      protegerCierreMientrasAnula(evento: Event): void;
    };
  }

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function () {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    HTMLDialogElement.prototype.showModal = abrirModalOriginal;
    HTMLDialogElement.prototype.close = cerrarModalOriginal;
  });

  it('carga inicialmente las ventas y muestra importe y estados', () => {
    const { fixture } = abrir();
    const pantalla: HTMLElement = fixture.nativeElement;

    expect(pantalla.querySelector('h1')?.textContent).toContain('Ventas');
    expect(pantalla.textContent).toContain('Q 125.50');
    expect(pantalla.textContent).toContain('Q 80.00');
    expect(pantalla.textContent).toContain('Registrada');
    expect(pantalla.textContent).toContain('Anulada');
    expect(pantalla.querySelectorAll('tbody tr')).toHaveLength(2);
  });

  it('consulta sin filtros y permite combinar ID, fecha y estado reiniciando la página', () => {
    const { fixture, http, componente } = abrir();
    const pantalla = controles(componente);
    pantalla.cambiarPagina(3);
    const paginaAnterior = http.expectOne((req) => req.url === `${environment.apiUrl}/ventas`);
    expect(paginaAnterior.request.params.get('pagina')).toBe('3');
    paginaAnterior.flush({
      contenido: [],
      totalElementos: 40,
      totalPaginas: 4,
      pagina: 3,
      tamanio: 10,
    });
    pantalla.idFiltro.set('41');
    pantalla.fechaFiltro.set('2026-12-27');
    pantalla.estadoFiltro.set('REGISTRADA');
    pantalla.consultar();

    const solicitud = http.expectOne((req) => req.url === `${environment.apiUrl}/ventas`);
    expect(solicitud.request.params.get('id')).toBe('41');
    expect(solicitud.request.params.get('fecha')).toBe('2026-12-27');
    expect(solicitud.request.params.get('estado')).toBe('REGISTRADA');
    expect(solicitud.request.params.get('pagina')).toBe('0');
    solicitud.flush(pagina([registrada]));
    fixture.detectChanges();
  });

  it('envía la página solicitada y corrige una página que dejó de existir', () => {
    const { fixture, http, componente } = abrir();
    controles(componente).cambiarPagina(2);
    const solicitud = http.expectOne((req) => req.url === `${environment.apiUrl}/ventas`);
    expect(solicitud.request.params.get('pagina')).toBe('2');
    solicitud.flush(pagina([], 0, 0, 2));

    const corregida = http.expectOne((req) => req.url === `${environment.apiUrl}/ventas`);
    expect(corregida.request.params.get('pagina')).toBe('0');
    corregida.flush(pagina([], 0, 0));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No hay ventas');
  });

  it('rechaza un ID inválido sin hacer una solicitud', () => {
    const { componente, http, fixture } = abrir();
    controles(componente).idFiltro.set('0');
    controles(componente).consultar();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('identificador entero positivo');
    http.expectNone((req) => req.url === `${environment.apiUrl}/ventas`);
  });

  it('muestra los errores de filtros con el formato común de la API', () => {
    const { fixture, componente, http } = abrir();
    controles(componente).consultar();
    http
      .expectOne((req) => req.url === `${environment.apiUrl}/ventas`)
      .flush(
        {
          codigo: 'DATO_INVALIDO',
          mensaje: 'El filtro no es válido.',
          campos: { id: 'Inválido.' },
        },
        { status: 400, statusText: 'Bad Request' },
      );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('El filtro no es válido.');
    expect(fixture.nativeElement.textContent).not.toContain('No hay ventas');
  });

  it('muestra la acción de anular solo para registradas y permite leer auditoría', () => {
    const { fixture, http, componente } = abrir();
    const pantalla: HTMLElement = fixture.nativeElement;
    expect(pantalla.querySelectorAll('button.enlace-peligro')).toHaveLength(1);
    expect(pantalla.textContent).toContain('Ver anulación');

    const boton = pantalla.querySelector<HTMLButtonElement>('button.enlace:not(.enlace-peligro)')!;
    controles(componente).abrirAuditoria(anulada, new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(pantalla.textContent).toContain('Producto equivocado');
    expect(pantalla.textContent).toContain('Gerente Centro');
    expect(pantalla.textContent).toContain('08:20');
    pantalla.querySelector<HTMLButtonElement>('#dialogo-auditoria button')?.click();
    fixture.detectChanges();
    expect(boton.isConnected).toBe(true);
    http.expectNone((req) => req.method === 'POST');
  });

  it('abre y cancela el diálogo sin anular', () => {
    const { fixture, http, componente } = abrir([registrada]);
    controles(componente).abrirAnulacion(registrada, new MouseEvent('click'));
    fixture.detectChanges();
    const pantalla: HTMLElement = fixture.nativeElement;
    expect(pantalla.querySelector('dialog[open]')).not.toBeNull();
    expect(pantalla.textContent).toContain('Total original');
    expect(pantalla.textContent).toContain('volverán a los lotes originales');

    pantalla.querySelector<HTMLButtonElement>('.acciones-dialogo .boton-secundario')!.click();
    fixture.detectChanges();
    http.expectNone((req) => req.method === 'POST');
    expect(pantalla.querySelector('dialog[open]')).toBeNull();
  });

  it('exige motivo no vacío y de hasta 250 caracteres', () => {
    const { fixture, http, componente } = abrir([registrada]);
    const pantalla = controles(componente);
    pantalla.abrirAnulacion(registrada, new MouseEvent('click'));
    fixture.detectChanges();
    const elemento: HTMLElement = fixture.nativeElement;
    const confirmar = elemento.querySelector<HTMLButtonElement>(
      '.acciones-dialogo .boton-peligro',
    )!;
    expect(confirmar.disabled).toBe(true);

    pantalla.motivo.set('     ');
    fixture.detectChanges();
    expect(confirmar.disabled).toBe(true);
    pantalla.motivo.set('x'.repeat(251));
    fixture.detectChanges();
    expect(confirmar.disabled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('250 caracteres');
    http.expectNone((req) => req.method === 'POST');
  });

  it('envía el motivo normalizado una vez y actualiza la venta tras el éxito', () => {
    const { fixture, http, componente } = abrir([registrada]);
    const pantalla = controles(componente);
    pantalla.abrirAnulacion(registrada, new MouseEvent('click'));
    pantalla.motivo.set('  Error de registro  ');
    fixture.detectChanges();
    pantalla.confirmarAnulacion();
    pantalla.confirmarAnulacion();

    const solicitud = http.expectOne(`${environment.apiUrl}/ventas/41/anulacion`);
    expect(solicitud.request.method).toBe('POST');
    expect(solicitud.request.body).toEqual({ motivo: 'Error de registro' });
    solicitud.flush({
      ventaId: 41,
      estado: 'ANULADA',
      motivo: 'Error de registro',
      fechaAnulacion: '2026-12-27T10:00:00',
      gerenteId: 8,
      gerente: 'Gerente Centro',
    });

    const recarga = http.expectOne(
      (req) => req.method === 'GET' && req.url === `${environment.apiUrl}/ventas`,
    );
    recarga.flush(
      pagina([
        {
          ...registrada,
          estado: 'ANULADA',
          anulacion: {
            ventaId: 41,
            estado: 'ANULADA',
            motivo: 'Error de registro',
            fechaAnulacion: '2026-12-27T10:00:00',
            gerenteId: 8,
            gerente: 'Gerente Centro',
          },
        },
      ]),
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('La venta 41 quedó anulada');
    expect(fixture.nativeElement.querySelector('button.enlace-peligro')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Ver anulación');
  });

  it('impide cerrar el diálogo con Escape mientras la anulación está en curso', () => {
    const { fixture, http, componente } = abrir([registrada]);
    const pantalla = controles(componente);
    pantalla.abrirAnulacion(registrada, new MouseEvent('click'));
    pantalla.motivo.set('Motivo válido');
    pantalla.confirmarAnulacion();
    const cancelar = new Event('cancel', { cancelable: true });
    pantalla.protegerCierreMientrasAnula(cancelar);
    fixture.detectChanges();

    expect(cancelar.defaultPrevented).toBe(true);
    expect(fixture.nativeElement.querySelector('dialog[open]')).not.toBeNull();
    http.expectOne(`${environment.apiUrl}/ventas/41/anulacion`).flush({
      ventaId: 41,
      estado: 'ANULADA',
      motivo: 'Motivo válido',
      fechaAnulacion: '2026-12-27T10:00:00',
      gerenteId: 8,
      gerente: 'Gerente Centro',
    });
    http
      .expectOne((req) => req.method === 'GET' && req.url === `${environment.apiUrl}/ventas`)
      .flush(pagina([]));
  });

  it('la venta desaparece del filtro Registrada después de anularla', () => {
    const { fixture, http, componente } = abrir([registrada]);
    const pantalla = controles(componente);
    pantalla.estadoFiltro.set('REGISTRADA');
    pantalla.consultar();
    http.expectOne((req) => req.url === `${environment.apiUrl}/ventas`).flush(pagina([registrada]));
    fixture.detectChanges();
    pantalla.abrirAnulacion(registrada, new MouseEvent('click'));
    pantalla.motivo.set('Duplicada');
    pantalla.confirmarAnulacion();
    http.expectOne(`${environment.apiUrl}/ventas/41/anulacion`).flush({
      ventaId: 41,
      estado: 'ANULADA',
      motivo: 'Duplicada',
      fechaAnulacion: '2026-12-27T10:00:00',
      gerenteId: 8,
      gerente: 'Gerente Centro',
    });
    http
      .expectOne((req) => req.method === 'GET' && req.url === `${environment.apiUrl}/ventas`)
      .flush(pagina([], 0, 0));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No hay ventas');
    expect(fixture.nativeElement.querySelector('button.enlace-peligro')).toBeNull();
  });

  it.each([
    [400, 'Revisa el motivo.'],
    [401, 'Tu sesión ya no es válida'],
    [403, 'Solo el gerente de la sucursal'],
    [404, 'No se encontró la venta'],
    [0, 'No se pudo conectar con el servidor'],
  ])('muestra un mensaje adecuado ante error HTTP %s', (estado, mensaje) => {
    const { fixture, http, componente } = abrir([registrada]);
    const pantalla = controles(componente);
    pantalla.abrirAnulacion(registrada, new MouseEvent('click'));
    pantalla.motivo.set('Motivo válido');
    pantalla.confirmarAnulacion();
    const solicitud = http.expectOne(`${environment.apiUrl}/ventas/41/anulacion`);
    if (estado === 0) solicitud.error(new ProgressEvent('error'));
    else solicitud.flush({ codigo: 'ERROR', mensaje }, { status: estado, statusText: 'Error' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(mensaje);
    expect(fixture.nativeElement.textContent).not.toContain('quedó anulada');
  });

  it('ante 409 cierra el diálogo e intenta actualizar el listado', () => {
    const { fixture, http, componente } = abrir([registrada]);
    const pantalla = controles(componente);
    pantalla.abrirAnulacion(registrada, new MouseEvent('click'));
    pantalla.motivo.set('Motivo válido');
    pantalla.confirmarAnulacion();
    http
      .expectOne(`${environment.apiUrl}/ventas/41/anulacion`)
      .flush(
        { codigo: 'VENTA_YA_ANULADA', mensaje: 'La venta ya está anulada.' },
        { status: 409, statusText: 'Conflict' },
      );
    const recarga = http.expectOne(
      (req) => req.method === 'GET' && req.url === `${environment.apiUrl}/ventas`,
    );
    recarga.flush(pagina([{ ...registrada, estado: 'ANULADA', anulacion: anulada.anulacion }]));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('ya fue anulada por otra operación');
    expect(fixture.nativeElement.querySelector('dialog[open]')).toBeNull();
  });

  it('distingue una anulación exitosa de una recarga que falla', () => {
    const { fixture, http, componente } = abrir([registrada]);
    const pantalla = controles(componente);
    pantalla.abrirAnulacion(registrada, new MouseEvent('click'));
    pantalla.motivo.set('Motivo válido');
    pantalla.confirmarAnulacion();
    http.expectOne(`${environment.apiUrl}/ventas/41/anulacion`).flush({
      ventaId: 41,
      estado: 'ANULADA',
      motivo: 'Motivo válido',
      fechaAnulacion: '2026-12-27T10:00:00',
      gerenteId: 8,
      gerente: 'Gerente Centro',
    });
    http
      .expectOne((req) => req.method === 'GET' && req.url === `${environment.apiUrl}/ventas`)
      .flush(
        { codigo: 'ERROR', mensaje: 'No se pudo consultar.' },
        { status: 500, statusText: 'Server Error' },
      );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('La venta 41 quedó anulada');
    expect(fixture.nativeElement.textContent).toContain('No se pudo consultar');
  });

  it('muestra el estado vacío de la consulta', () => {
    const { fixture } = abrir([]);
    expect(fixture.nativeElement.textContent).toContain(
      'No hay ventas para los filtros seleccionados',
    );
  });
});
