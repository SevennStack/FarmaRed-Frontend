import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { Existencias } from './existencias';

describe('Existencias', () => {
  function abrir(): ComponentFixture<Existencias> {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(Existencias);
    TestBed.inject(HttpTestingController)
      .expectOne((req) => req.url === `${environment.apiUrl}/productos`)
      .flush([
        {
          id: 1,
          codigo: 'MED-001',
          nombre: 'Paracetamol',
          presentacion: 'Caja de 20 tabletas',
          precio: 12,
          categoria: 'Analgésicos',
          requiereReceta: false,
          existenciaMinima: 10,
          activo: true,
        },
        {
          id: 2,
          codigo: 'MED-002',
          nombre: 'Ibuprofeno',
          presentacion: 'Caja de 10 tabletas',
          precio: 15,
          categoria: 'Analgésicos',
          requiereReceta: false,
          existenciaMinima: 5,
          activo: true,
        },
      ]);
    TestBed.inject(HttpTestingController)
      .expectOne(`${environment.apiUrl}/sucursales`)
      .flush([
        { id: 3, nombre: 'Centro', direccion: 'Zona 1' },
        { id: 4, nombre: 'Norte', direccion: 'Zona 18' },
      ]);
    fixture.detectChanges();
    return fixture;
  }

  function consultar(fixture: ComponentFixture<Existencias>, producto?: string, sucursal?: string) {
    const componente = fixture.componentInstance as unknown as {
      productoId: number | null;
      sucursalId: number | null;
      cargandoCatalogos: () => boolean;
      consultar: () => void;
    };
    expect(componente.cargandoCatalogos()).toBe(false);
    componente.productoId = producto ? (producto === 'Paracetamol' ? 1 : 2) : null;
    componente.sucursalId = sucursal ? (sucursal === 'Centro' ? 3 : 4) : null;
    componente.consultar();
    fixture.detectChanges();
  }

  const detalleVigente = {
    id: 10,
    numero: 'LOT-10',
    cantidad: 30,
    costo: 4.25,
    proveedor: 'Distribuidora Central',
    fechaVencimiento: '2027-06-30',
    vencido: false,
  };
  const segundoDetalleVigente = {
    id: 12,
    numero: 'LOT-12',
    cantidad: 20,
    costo: 3.75,
    proveedor: 'Farmacéutica del Norte',
    fechaVencimiento: '2027-08-15',
    vencido: false,
  };
  const detalleVencido = {
    id: 11,
    numero: 'LOT-11',
    cantidad: 10,
    costo: 4.5,
    proveedor: 'Proveedor Norte',
    fechaVencimiento: '2025-01-10',
    vencido: true,
  };

  it('carga productos y sucursales y mantiene el botón deshabilitado sin filtros', () => {
    const fixture = abrir();
    const pantalla: HTMLElement = fixture.nativeElement;

    expect(pantalla.querySelector('#producto')?.textContent).toContain('MED-001');
    expect(pantalla.querySelector('#sucursal')?.textContent).toContain('Centro');
    expect(pantalla.querySelector('app-campo label[for="producto"]')?.textContent).toContain(
      'Producto',
    );
    expect(pantalla.querySelector('app-campo label[for="sucursal"]')?.textContent).toContain(
      'Sucursal',
    );
    expect(pantalla.querySelectorAll('form.filtros-existencias > app-campo')).toHaveLength(2);
    const boton = pantalla.querySelector('button');
    expect(boton?.classList.contains('boton')).toBe(true);
    expect(boton?.hasAttribute('disabled')).toBe(true);
  });

  it('consulta por producto y muestra 50 disponibles, 10 vencidas y el detalle', () => {
    const fixture = abrir();
    consultar(fixture, 'Paracetamol');
    const solicitud = TestBed.inject(HttpTestingController).expectOne(
      (req) => req.url === `${environment.apiUrl}/lotes/existencias`,
    );
    expect(solicitud.request.params.keys()).toEqual(['productoId']);
    expect(solicitud.request.params.get('productoId')).toBe('1');
    solicitud.flush([
      {
        productoId: 1,
        codigo: 'MED-001',
        producto: 'Paracetamol',
        presentacion: 'Caja de 20 tabletas',
        sucursalId: 3,
        sucursal: 'Centro',
        disponibles: 50,
        vencidas: 10,
        lotes: [detalleVigente, segundoDetalleVigente, detalleVencido],
      },
    ]);
    fixture.detectChanges();
    const pantalla: HTMLElement = fixture.nativeElement;

    expect(pantalla.querySelector('tbody')?.textContent).toContain('50');
    expect(pantalla.querySelector('tbody')?.textContent).toContain('10');
    expect(pantalla.querySelector('.cantidad-disponible')?.textContent).toContain('50');
    expect(pantalla.querySelector('.cantidad-vencida')?.textContent).toContain('10');
    const botonLotes = pantalla.querySelector('.boton-expandir') as HTMLButtonElement;
    const filaPrincipal = botonLotes.closest('tr');
    const filaDetalle = filaPrincipal?.nextElementSibling as HTMLTableRowElement;
    expect(botonLotes.type).toBe('button');
    expect(botonLotes.textContent).toContain('Ver 3 lotes');
    expect(botonLotes.getAttribute('aria-expanded')).toBe('false');
    expect(botonLotes.getAttribute('aria-controls')).toBe('detalle-lotes-1-3');
    expect(filaPrincipal?.classList.contains('fila-existencia')).toBe(true);
    expect(filaDetalle.classList.contains('fila-detalle')).toBe(true);
    expect(filaDetalle.cells[0].colSpan).toBe(6);
    expect(filaDetalle.hidden).toBe(true);

    botonLotes.click();
    fixture.detectChanges();
    const detalleAccesible = filaDetalle.querySelector('.tabla-lotes');
    expect(detalleAccesible?.getAttribute('role')).toBe('region');
    expect(detalleAccesible?.getAttribute('tabindex')).toBe('0');
    expect(detalleAccesible?.getAttribute('aria-label')).toContain('Paracetamol');
    expect(botonLotes.getAttribute('aria-expanded')).toBe('true');
    expect(botonLotes.textContent).toContain('Ocultar lotes');
    expect(filaDetalle.hidden).toBe(false);
    expect(pantalla.querySelector('tbody')?.textContent).toContain('LOT-10');
    expect(pantalla.querySelector('tbody')?.textContent).toContain('LOT-12');
    expect(pantalla.querySelector('tbody')?.textContent).toContain('Q 4.25');
    expect(pantalla.querySelector('tbody')?.textContent).toContain('Farmacéutica del Norte');
    expect(pantalla.querySelector('tbody')?.textContent).toContain('Vigente');
    expect(pantalla.querySelector('tbody')?.textContent).toContain('Vencido');
    expect(pantalla.querySelector('tbody')?.textContent).toContain('2027-06-30');
    TestBed.inject(HttpTestingController).expectNone((req) =>
      req.url.endsWith('/lotes/existencias'),
    );

    botonLotes.click();
    fixture.detectChanges();
    expect(botonLotes.getAttribute('aria-expanded')).toBe('false');
    expect(botonLotes.textContent).toContain('Ver 3 lotes');
    expect(filaDetalle.hidden).toBe(true);
    TestBed.inject(HttpTestingController).expectNone((req) =>
      req.url.endsWith('/lotes/existencias'),
    );
  });

  it('consulta solo por sucursal y envía únicamente sucursalId', () => {
    const fixture = abrir();
    consultar(fixture, undefined, 'Norte');
    const solicitud = TestBed.inject(HttpTestingController).expectOne(
      (req) => req.url === `${environment.apiUrl}/lotes/existencias`,
    );

    expect(solicitud.request.params.keys()).toEqual(['sucursalId']);
    expect(solicitud.request.params.get('sucursalId')).toBe('4');
    solicitud.flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No hay resultados');
  });

  it('consulta por producto y sucursal al mismo tiempo', () => {
    const fixture = abrir();
    consultar(fixture, 'Paracetamol', 'Norte');
    const solicitud = TestBed.inject(HttpTestingController).expectOne(
      (req) => req.url === `${environment.apiUrl}/lotes/existencias`,
    );

    expect(solicitud.request.params.get('productoId')).toBe('1');
    expect(solicitud.request.params.get('sucursalId')).toBe('4');
    expect(solicitud.request.params.keys()).toHaveLength(2);
    solicitud.flush([]);
  });

  it('mantiene separados los resultados del producto entre sucursales', () => {
    const fixture = abrir();
    consultar(fixture, 'Paracetamol');
    TestBed.inject(HttpTestingController)
      .expectOne((req) => req.url.endsWith('/lotes/existencias'))
      .flush([
        {
          productoId: 1,
          codigo: 'MED-001',
          producto: 'Paracetamol',
          presentacion: 'Caja de 20 tabletas',
          sucursalId: 3,
          sucursal: 'Centro',
          disponibles: 50,
          vencidas: 10,
          lotes: [detalleVigente, segundoDetalleVigente, detalleVencido],
        },
        {
          productoId: 1,
          codigo: 'MED-001',
          producto: 'Paracetamol',
          presentacion: 'Caja de 20 tabletas',
          sucursalId: 4,
          sucursal: 'Norte',
          disponibles: 7,
          vencidas: 0,
          lotes: [{ ...detalleVigente, id: 13, cantidad: 7 }],
        },
      ]);
    fixture.detectChanges();
    const filas = fixture.nativeElement.querySelectorAll('.fila-existencia');

    expect(filas).toHaveLength(2);
    expect(filas[0].textContent).toContain('Centro');
    expect(filas[0].textContent).toContain('50');
    expect(filas[1].textContent).toContain('Norte');
    expect(filas[1].textContent).toContain('7');
  });

  it('expande varias combinaciones de producto y sucursal sin solicitudes adicionales', () => {
    const fixture = abrir();
    consultar(fixture, 'Paracetamol');
    const http = TestBed.inject(HttpTestingController);
    http
      .expectOne((req) => req.url.endsWith('/lotes/existencias'))
      .flush([
        {
          productoId: 1,
          codigo: 'MED-001',
          producto: 'Paracetamol',
          presentacion: 'Caja de 20 tabletas',
          sucursalId: 3,
          sucursal: 'Centro',
          disponibles: 50,
          vencidas: 0,
          lotes: [detalleVigente],
        },
        {
          productoId: 1,
          codigo: 'MED-001',
          producto: 'Paracetamol',
          presentacion: 'Caja de 20 tabletas',
          sucursalId: 4,
          sucursal: 'Norte',
          disponibles: 20,
          vencidas: 0,
          lotes: [segundoDetalleVigente],
        },
      ]);
    fixture.detectChanges();

    const filas = fixture.nativeElement.querySelectorAll('.fila-existencia');
    const botones = fixture.nativeElement.querySelectorAll(
      '.boton-expandir',
    ) as NodeListOf<HTMLButtonElement>;
    const detalles = fixture.nativeElement.querySelectorAll(
      '.fila-detalle',
    ) as NodeListOf<HTMLTableRowElement>;
    expect(filas).toHaveLength(2);
    expect(botones).toHaveLength(2);
    expect(detalles).toHaveLength(2);
    expect(botones[0].getAttribute('aria-controls')).not.toBe(
      botones[1].getAttribute('aria-controls'),
    );

    botones[0].click();
    fixture.detectChanges();
    expect(botones[0].getAttribute('aria-expanded')).toBe('true');
    expect(botones[1].getAttribute('aria-expanded')).toBe('false');
    expect(detalles[0].hidden).toBe(false);
    expect(detalles[1].hidden).toBe(true);

    botones[1].click();
    fixture.detectChanges();
    expect(botones[0].getAttribute('aria-expanded')).toBe('true');
    expect(botones[1].getAttribute('aria-expanded')).toBe('true');
    expect(detalles[0].hidden).toBe(false);
    expect(detalles[1].hidden).toBe(false);
    http.expectNone((req) => req.url.endsWith('/lotes/existencias'));
  });

  it('limpia las expansiones al cambiar filtros y al iniciar otra consulta', () => {
    const fixture = abrir();
    consultar(fixture, 'Paracetamol');
    const http = TestBed.inject(HttpTestingController);
    const respuesta = [
      {
        productoId: 1,
        codigo: 'MED-001',
        producto: 'Paracetamol',
        presentacion: 'Caja de 20 tabletas',
        sucursalId: 3,
        sucursal: 'Centro',
        disponibles: 30,
        vencidas: 0,
        lotes: [detalleVigente],
      },
    ];
    http.expectOne((req) => req.url.endsWith('/lotes/existencias')).flush(respuesta);
    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector('.boton-expandir') as HTMLButtonElement;
    boton.click();
    fixture.detectChanges();
    expect(boton.getAttribute('aria-expanded')).toBe('true');

    const componente = fixture.componentInstance as unknown as {
      productoId: number | null;
      cambiarFiltros: () => void;
      consultar: () => void;
      estaExpandido: (existencia: (typeof respuesta)[number]) => boolean;
    };
    componente.productoId = 2;
    componente.cambiarFiltros();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.fila-existencia')).toBeNull();
    expect(componente.estaExpandido(respuesta[0])).toBe(false);

    componente.productoId = 1;
    componente.consultar();
    http.expectOne((req) => req.url.endsWith('/lotes/existencias')).flush(respuesta);
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('.boton-expandir')?.getAttribute('aria-expanded'),
    ).toBe('false');
  });

  it('indica que no hay lotes en una combinación sin inventario', () => {
    const fixture = abrir();
    consultar(fixture, 'Paracetamol');
    TestBed.inject(HttpTestingController)
      .expectOne((req) => req.url.endsWith('/lotes/existencias'))
      .flush([
        {
          productoId: 1,
          codigo: 'MED-001',
          producto: 'Paracetamol',
          presentacion: 'Caja de 20 tabletas',
          sucursalId: 3,
          sucursal: 'Centro',
          disponibles: 0,
          vencidas: 0,
          lotes: [],
        },
      ]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('tbody')?.textContent).toContain('0');
    expect(fixture.nativeElement.querySelector('tbody')?.textContent).toContain('No hay lotes');
    expect(fixture.nativeElement.querySelector('.cantidad-disponible')).toBeNull();
    expect(fixture.nativeElement.querySelector('.cantidad-vencida')).toBeNull();
  });

  it('distingue una combinación con solo lotes vencidos', () => {
    const fixture = abrir();
    consultar(fixture, 'Paracetamol');
    TestBed.inject(HttpTestingController)
      .expectOne((req) => req.url.endsWith('/lotes/existencias'))
      .flush([
        {
          productoId: 1,
          codigo: 'MED-001',
          producto: 'Paracetamol',
          presentacion: 'Caja de 20 tabletas',
          sucursalId: 3,
          sucursal: 'Centro',
          disponibles: 0,
          vencidas: 10,
          lotes: [detalleVencido],
        },
      ]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('tbody')?.textContent).toContain('0');
    expect(fixture.nativeElement.querySelector('tbody')?.textContent).toContain('10');
    expect(fixture.nativeElement.querySelector('.boton-expandir')?.textContent).toContain(
      'Ver 1 lote',
    );
  });

  it('limpia el resultado al cambiar los filtros', () => {
    const fixture = abrir();
    consultar(fixture, 'Paracetamol');
    TestBed.inject(HttpTestingController)
      .expectOne((req) => req.url.endsWith('/lotes/existencias'))
      .flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No hay resultados');

    const componente = fixture.componentInstance as unknown as {
      productoId: number | null;
      cambiarFiltros: () => void;
    };
    componente.productoId = 2;
    componente.cambiarFiltros();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('No hay resultados');
  });

  it('evita solicitudes duplicadas mientras la consulta está pendiente', () => {
    const fixture = abrir();
    consultar(fixture, 'Paracetamol');
    const boton = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    boton.click();
    const http = TestBed.inject(HttpTestingController);
    const solicitud = http.expectOne((req) => req.url.endsWith('/lotes/existencias'));
    expect(boton.disabled).toBe(true);
    http.expectNone((req) => req.url.endsWith('/lotes/existencias'));
    solicitud.flush([]);
  });

  it('muestra el error HTTP de la consulta', () => {
    const fixture = abrir();
    consultar(fixture, 'Paracetamol');
    TestBed.inject(HttpTestingController)
      .expectOne((req) => req.url.endsWith('/lotes/existencias'))
      .flush(
        { codigo: 'ERROR', mensaje: 'No fue posible consultar existencias.' },
        { status: 500, statusText: 'Server Error' },
      );
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role=alert]')?.textContent).toContain(
      'No fue posible consultar existencias.',
    );
  });

  it('muestra el error si no puede cargar los catálogos', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(Existencias);
    const http = TestBed.inject(HttpTestingController);
    const productos = http.expectOne((req) => req.url === `${environment.apiUrl}/productos`);
    const sucursales = http.expectOne(`${environment.apiUrl}/sucursales`);
    sucursales.flush([{ id: 3, nombre: 'Centro', direccion: 'Zona 1' }]);
    productos.flush(
      { mensaje: 'Catálogo no disponible' },
      { status: 503, statusText: 'Unavailable' },
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role=alert]')?.textContent).toContain(
      'Catálogo no disponible',
    );
  });
});
