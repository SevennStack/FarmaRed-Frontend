import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { conSesion } from './pruebas';
import { AutenticacionService, Rol } from './servicios/autenticacion.service';
import { tokenInterceptor } from './servicios/token.interceptor';

describe('Rutas y sesión', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(withInterceptors([tokenInterceptor])),
        provideHttpClientTesting(),
      ],
    });
  });

  const direccion = () => TestBed.inject(Router).url;

  // HU-02 C2
  it('pide iniciar sesión al escribir la dirección de una pantalla interna', async () => {
    // Dada una persona sin sesión, cuando escribe la dirección de una pantalla interna
    await RouterTestingHarness.create('/usuarios');

    // Entonces llega al inicio de sesión
    expect(direccion()).toBe('/inicio-sesion');
  });

  it('lleva al inicio a quien ya inició sesión', async () => {
    // Dado un cajero con sesión
    conSesion('CAJERO');

    // Cuando abre el inicio de sesión
    await RouterTestingHarness.create('/inicio-sesion');

    // Entonces llega a la pantalla de inicio
    expect(direccion()).toBe('/');
  });

  // HU-03 C1
  it('muestra el aviso al abrir una pantalla de otro rol', async () => {
    // Dado un bodeguero con sesión
    conSesion('BODEGUERO');

    // Cuando abre una pantalla del administrador general
    const pantalla = await RouterTestingHarness.create('/usuarios');

    // Entonces ve el aviso de que no tiene permiso
    expect(direccion()).toBe('/sin-permiso');
    expect(pantalla.routeNativeElement?.textContent).toContain('No tienes permiso');
  });

  it('abre las pantallas del rol', async () => {
    // Dado un bodeguero con sesión
    conSesion('BODEGUERO');

    // Cuando abre una pantalla de su rol
    await RouterTestingHarness.create('/traslados');

    // Entonces la ve
    expect(direccion()).toBe('/traslados');
  });

  it('muestra el hub de reportes y permite abrir el reporte de traslados', async () => {
    // Dado un administrador general que entra a reportes
    conSesion('ADMINISTRADOR_GENERAL');
    const pantalla = await RouterTestingHarness.create('/reportes');

    // Entonces ve el hub y los reportes que contempla el proyecto
    expect(pantalla.routeNativeElement?.textContent).toContain('Ventas por sucursal y fechas');
    expect(pantalla.routeNativeElement?.textContent).toContain('Productos más vendidos');
    expect(pantalla.routeNativeElement?.textContent).toContain('Lotes por vencer');
    const enlaces = [...pantalla.routeNativeElement!.querySelectorAll('a.reporte')];
    expect(enlaces.map((enlace) => enlace.getAttribute('href'))).toEqual([
      '/reportes/traslados',
      '/reportes/ventas',
      '/reportes/productos-mas-vendidos',
      '/reportes/lotes-por-vencer',
    ]);

    // Cuando abre el reporte disponible, se consulta con los estados pendientes predeterminados
    pantalla
      .routeNativeElement!.querySelector<HTMLAnchorElement>('a[href="/reportes/traslados"]')!
      .click();
    await pantalla.fixture.whenStable();
    const consulta = TestBed.inject(HttpTestingController).expectOne(
      ({ url }) => url === `${environment.apiUrl}/reportes/traslados`,
    );
    expect(consulta.request.params.getAll('estados')).toEqual([
      'SOLICITADO',
      'APROBADO',
      'ENVIADO',
    ]);
    consulta.flush({ contenido: [], totalElementos: 0, totalPaginas: 0, pagina: 0, tamanio: 10 });

    // Y llega a la pantalla de traslados sin abandonar la sección de reportes
    expect(direccion()).toBe('/reportes/traslados');
    expect(
      pantalla.routeNativeElement?.querySelector('app-reporte-traslados-pendientes'),
    ).not.toBeNull();
    TestBed.inject(HttpTestingController).verify();
  });

  // HU-29
  it('abre el reporte de lotes por vencer desde el hub de reportes', async () => {
    // Dado un administrador general en los reportes
    conSesion('ADMINISTRADOR_GENERAL');
    const pantalla = await RouterTestingHarness.create('/reportes');

    // Cuando abre el de lotes por vencer
    pantalla
      .routeNativeElement!.querySelector<HTMLAnchorElement>('a[href="/reportes/lotes-por-vencer"]')!
      .click();
    await pantalla.fixture.whenStable();

    // Entonces llega a su pantalla
    expect(direccion()).toBe('/reportes/lotes-por-vencer');
    expect(
      pantalla.routeNativeElement?.querySelector('app-reporte-lotes-por-vencer'),
    ).not.toBeNull();
  });

  it.each<Rol>(['GERENTE', 'CAJERO', 'BODEGUERO'])(
    'no deja entrar al reporte de lotes por vencer al %s',
    async (rol) => {
      // Dado un usuario que no es administrador general, cuando abre el reporte, entonces no tiene permiso
      conSesion(rol);

      await RouterTestingHarness.create('/reportes/lotes-por-vencer');

      expect(direccion()).toBe('/sin-permiso');
    },
  );

  // HU-16
  it('abre el carrito al cajero y consulta productos con su token', async () => {
    conSesion('CAJERO');

    const pantalla = await RouterTestingHarness.create('/nueva-venta');
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(`${environment.apiUrl}/caja/turno`).flush({
      fecha: '2026-12-28',
      estado: 'ABIERTO',
      totalVendido: null,
      efectivoDeclarado: null,
      diferencia: null,
      resultado: null,
    });
    const consulta = http.expectOne(({ url }) => url === `${environment.apiUrl}/ventas/productos`);

    expect(direccion()).toBe('/nueva-venta');
    expect(pantalla.routeNativeElement?.querySelector('app-nueva-venta')).not.toBeNull();
    expect(consulta.request.headers.get('Authorization')).toBe('Bearer token');
    consulta.flush([]);
    http.verify();
  });

  it('abre el cierre de turno al cajero', async () => {
    conSesion('CAJERO');
    const pantalla = await RouterTestingHarness.create('/cierre-turno');
    const consulta = TestBed.inject(HttpTestingController).expectOne(
      `${environment.apiUrl}/caja/turno`,
    );
    expect(direccion()).toBe('/cierre-turno');
    expect(pantalla.routeNativeElement?.querySelector('app-cierre-turno')).not.toBeNull();
    consulta.flush({
      fecha: '2026-12-28',
      estado: 'ABIERTO',
      totalVendido: null,
      efectivoDeclarado: null,
      diferencia: null,
      resultado: null,
    });
  });

  it('redirige al inicio de sesión si no hay sesión al abrir el cierre', async () => {
    await RouterTestingHarness.create('/cierre-turno');
    expect(direccion()).toBe('/inicio-sesion');
    TestBed.inject(HttpTestingController).verify();
  });

  it.each<Rol>(['GERENTE', 'ADMINISTRADOR_GENERAL', 'BODEGUERO'])(
    'rechaza la ruta de cierre de turno al rol %s',
    async (rol) => {
      conSesion(rol);
      await RouterTestingHarness.create('/cierre-turno');
      expect(direccion()).toBe('/sin-permiso');
      TestBed.inject(HttpTestingController).verify();
    },
  );

  it('protege la ruta de nueva venta frente a otros roles', async () => {
    conSesion('GERENTE');

    await RouterTestingHarness.create('/nueva-venta');

    expect(direccion()).toBe('/sin-permiso');
    TestBed.inject(HttpTestingController).verify();
  });

  it('abre la consulta de ventas del gerente', async () => {
    conSesion('GERENTE');

    const pantalla = await RouterTestingHarness.create('/ventas');
    const consulta = TestBed.inject(HttpTestingController).expectOne(
      (req) => req.url === `${environment.apiUrl}/ventas`,
    );
    expect(direccion()).toBe('/ventas');
    expect(pantalla.routeNativeElement?.querySelector('app-ventas')).not.toBeNull();
    consulta.flush({ contenido: [], totalElementos: 0, totalPaginas: 0, pagina: 0, tamanio: 10 });
  });

  it.each<Rol>(['CAJERO', 'BODEGUERO', 'ADMINISTRADOR_GENERAL'])(
    'rechaza la ruta de ventas al rol %s',
    async (rol) => {
      conSesion(rol);

      await RouterTestingHarness.create('/ventas');

      expect(direccion()).toBe('/sin-permiso');
      TestBed.inject(HttpTestingController).verify();
    },
  );

  // HU-22
  it('abre la solicitud de traslado al gerente', async () => {
    // Dado un gerente con sesión
    conSesion('GERENTE');

    // Cuando abre los traslados
    const pantalla = await RouterTestingHarness.create('/traslados');

    // Entonces ve el formulario
    expect(direccion()).toBe('/traslados');
    expect(pantalla.routeNativeElement?.querySelector('app-solicitud-traslado')).not.toBeNull();
  });

  // HU-24
  it('abre los envíos de traslado al bodeguero', async () => {
    // Dado un bodeguero, que comparte la opción del menú
    conSesion('BODEGUERO');

    // Cuando abre los traslados
    const pantalla = await RouterTestingHarness.create('/traslados');

    // Entonces ve la pantalla para marcar como enviados los traslados aprobados
    expect(pantalla.routeNativeElement?.querySelector('app-solicitud-traslado')).toBeNull();
    expect(pantalla.routeNativeElement?.querySelector('app-envios-traslados')).not.toBeNull();
  });

  it.each<Rol>(['CAJERO', 'ADMINISTRADOR_GENERAL'])(
    'no deja entrar a los traslados al %s',
    async (rol) => {
      conSesion(rol);

      await RouterTestingHarness.create('/traslados');

      expect(direccion()).toBe('/sin-permiso');
    },
  );

  // HU-23
  it('lleva al gerente de solicitar un traslado a las solicitudes recibidas', async () => {
    // Dado un gerente que está solicitando un traslado
    conSesion('GERENTE');
    const pantalla = await RouterTestingHarness.create('/traslados');

    // Cuando pulsa el enlace de las solicitudes recibidas
    pantalla
      .routeNativeElement!.querySelector<HTMLAnchorElement>('a[href="/traslados/solicitudes"]')!
      .click();
    await pantalla.fixture.whenStable();

    // Entonces llega a ellas y puede volver
    expect(direccion()).toBe('/traslados/solicitudes');
    const recibidas = pantalla.routeNativeElement?.querySelector('app-solicitudes-recibidas');
    expect(recibidas?.querySelector('a[href="/traslados"]')).not.toBeNull();
  });

  it.each<Rol>(['BODEGUERO', 'CAJERO', 'ADMINISTRADOR_GENERAL'])(
    'no deja entrar a las solicitudes recibidas al %s',
    async (rol) => {
      conSesion(rol);

      await RouterTestingHarness.create('/traslados/solicitudes');

      expect(direccion()).toBe('/sin-permiso');
    },
  );

  it('pide iniciar sesión para ver las solicitudes recibidas', async () => {
    await RouterTestingHarness.create('/traslados/solicitudes');

    expect(direccion()).toBe('/inicio-sesion');
  });

  // HU-25
  it('lleva al bodeguero de enviar traslados a recibirlos', async () => {
    // Dado un bodeguero que está enviando traslados
    conSesion('BODEGUERO');
    const pantalla = await RouterTestingHarness.create('/traslados');

    // Cuando pulsa el enlace para recibirlos
    pantalla
      .routeNativeElement!.querySelector<HTMLAnchorElement>('a[href="/traslados/recepciones"]')!
      .click();
    await pantalla.fixture.whenStable();

    // Entonces llega a la recepción y puede volver
    expect(direccion()).toBe('/traslados/recepciones');
    const recepcion = pantalla.routeNativeElement?.querySelector('app-recepcion-traslados');
    expect(recepcion?.querySelector('.titulo a[href="/traslados"]')).not.toBeNull();
  });

  it.each<Rol>(['GERENTE', 'CAJERO', 'ADMINISTRADOR_GENERAL'])(
    'no deja entrar a la recepción de traslados al %s',
    async (rol) => {
      conSesion(rol);

      await RouterTestingHarness.create('/traslados/recepciones');

      expect(direccion()).toBe('/sin-permiso');
    },
  );

  // HU-14 y HU-15
  it('abre las alertas de vencimiento y de productos al gerente', async () => {
    // Dado un gerente con sesión
    conSesion('GERENTE');

    // Cuando abre las alertas
    const pantalla = await RouterTestingHarness.create('/alertas');

    // Entonces ve las dos secciones y no el aviso provisional
    expect(direccion()).toBe('/alertas');
    expect(pantalla.routeNativeElement?.textContent).toContain('Alertas de vencimiento');
    expect(pantalla.routeNativeElement?.textContent).toContain('Productos bajo el mínimo');
  });

  it.each<Rol>(['CAJERO', 'BODEGUERO', 'ADMINISTRADOR_GENERAL'])(
    'no deja entrar a las alertas al %s',
    async (rol) => {
      // Dado un usuario que no es gerente, cuando abre las alertas, entonces ve que no tiene permiso
      conSesion(rol);

      await RouterTestingHarness.create('/alertas');

      expect(direccion()).toBe('/sin-permiso');
    },
  );

  it('abre existencias al gerente y carga sus catálogos', async () => {
    conSesion('GERENTE');

    const pantalla = await RouterTestingHarness.create('/existencias');
    const http = TestBed.inject(HttpTestingController);
    http.expectOne((req) => req.url === `${environment.apiUrl}/productos`).flush([]);
    http.expectOne(`${environment.apiUrl}/sucursales`).flush([]);
    await pantalla.fixture.whenStable();

    expect(direccion()).toBe('/existencias');
    expect(pantalla.routeNativeElement?.querySelector('app-existencias')).not.toBeNull();
    expect(pantalla.routeNativeElement?.textContent).toContain('Existencias');
  });

  it.each<Rol>(['CAJERO', 'BODEGUERO', 'ADMINISTRADOR_GENERAL'])(
    'no deja abrir existencias al %s mediante URL directa',
    async (rol) => {
      conSesion(rol);

      await RouterTestingHarness.create('/existencias');

      expect(direccion()).toBe('/sin-permiso');
      TestBed.inject(HttpTestingController).verify();
    },
  );

  // HU-02 C1
  it('cerrar sesión anula el token y bloquea las pantallas internas', async () => {
    // Dado un cajero con sesión en la pantalla de inicio
    conSesion('CAJERO');
    const pantalla = await RouterTestingHarness.create('/');
    const http = TestBed.inject(HttpTestingController);

    // Cuando cierra la sesión
    pantalla
      .routeNativeElement!.querySelector<HTMLButtonElement>('header .usuario button')!
      .click();
    const cierre = http.expectOne(`${environment.apiUrl}/autenticacion/cierre`);

    // Entonces se anula su token y ya no puede abrir las pantallas internas
    expect(cierre.request.headers.get('Authorization')).toBe('Bearer token');
    cierre.flush(null);
    await pantalla.fixture.whenStable();
    expect(direccion()).toBe('/inicio-sesion');

    await pantalla.navigateByUrl('/');
    expect(direccion()).toBe('/inicio-sesion');
    expect(sessionStorage.length).toBe(0);
  });

  it('vuelve al inicio de sesión cuando la API rechaza el token', async () => {
    // Dado un cajero con sesión en la pantalla de inicio
    conSesion('CAJERO');
    const pantalla = await RouterTestingHarness.create('/');

    // Cuando la API responde que su token no es válido
    TestBed.inject(HttpClient)
      .get(`${environment.apiUrl}/productos`)
      .subscribe({ error: () => undefined });
    TestBed.inject(HttpTestingController)
      .expectOne(`${environment.apiUrl}/productos`)
      .flush(null, { status: 401, statusText: 'Unauthorized' });
    await pantalla.fixture.whenStable();

    // Entonces se borra su sesión y vuelve al inicio de sesión
    expect(TestBed.inject(AutenticacionService).sesion()).toBeNull();
    expect(direccion()).toBe('/inicio-sesion');
  });

  it('no envía el token a otros sitios', () => {
    // Dado un cajero con sesión
    conSesion('CAJERO');

    // Cuando se hace una solicitud a otro sitio
    TestBed.inject(HttpClient).get('https://otro-sitio.test/datos').subscribe();

    const solicitud = TestBed.inject(HttpTestingController).expectOne(
      'https://otro-sitio.test/datos',
    );

    // Entonces no lleva el token
    expect(solicitud.request.headers.has('Authorization')).toBe(false);
  });
});
