import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';

import { environment } from '../../../../environments/environment';
import { elegir, enviar, errorEn, escribir } from '../../../pruebas';
import { FormularioUsuario } from './formulario-usuario';

describe('FormularioUsuario al registrar', () => {
  const ruta = `${environment.apiUrl}/usuarios`;
  let fixture: ComponentFixture<FormularioUsuario>;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FormularioUsuario);
    http
      .expectOne(`${environment.apiUrl}/sucursales`)
      .flush([{ id: 1, nombre: 'Centro', direccion: 'Zona 1' }]);
    await fixture.whenStable();
    escribir(fixture, 'nombreCompleto', 'Juan Pérez');
    escribir(fixture, 'nombreUsuario', 'jperez');
    escribir(fixture, 'contrasena', 'clave-segura');
  });

  afterEach(() => http.verify());

  // HU-04 C1
  it('registra al cajero con su sucursal y vuelve a la lista', async () => {
    // Dados los datos de un cajero de la sucursal Centro
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    elegir(fixture, 'rol', 'Cajero');
    await fixture.whenStable();
    elegir(fixture, 'sucursalId', 'Centro');

    // Cuando se guarda
    await enviar(fixture);

    // Entonces se envían sus datos y vuelve a la lista
    const solicitud = http.expectOne(ruta);
    expect(solicitud.request.body).toEqual({
      nombreCompleto: 'Juan Pérez',
      nombreUsuario: 'jperez',
      contrasena: 'clave-segura',
      rol: 'CAJERO',
      sucursalId: 1,
    });
    solicitud.flush({});
    expect(navegar.mock.calls[0][0]).toBe('/usuarios');
  });

  it('muestra en la vista previa el rol, la sucursal y lo que podrá usar', async () => {
    // Dado el formulario lleno, cuando se eligen el rol y la sucursal
    elegir(fixture, 'rol', 'Cajero');
    await fixture.whenStable();
    elegir(fixture, 'sucursalId', 'Centro');
    await fixture.whenStable();

    // Entonces la vista previa los muestra, sin la contraseña
    const vista = fixture.nativeElement.querySelector('app-vitrina').textContent;
    for (const dato of ['Juan Pérez', 'Cajero', 'Centro', 'Nueva venta, Cierre de turno']) {
      expect(vista).toContain(dato);
    }
    expect(vista).not.toContain('clave-segura');
  });

  // HU-04 C2
  it('muestra que el usuario ya existe', async () => {
    // Dado un nombre de usuario que ya existe
    elegir(fixture, 'rol', 'Administrador general');

    // Cuando se guarda y la API lo rechaza
    await enviar(fixture);
    http
      .expectOne(ruta)
      .flush(
        { codigo: 'DATO_DUPLICADO', mensaje: 'El nombre de usuario ya existe.', campos: {} },
        { status: 409, statusText: 'Conflict' },
      );
    await fixture.whenStable();

    // Entonces se ve el mensaje
    expect(fixture.nativeElement.querySelector('[role=alert]').textContent).toContain('ya existe');
  });

  // HU-04 C3
  it('no guarda sin sucursal cuando el rol la exige', async () => {
    // Dado un rol que exige sucursal
    elegir(fixture, 'rol', 'Bodeguero');

    // Cuando se guarda sin elegirla
    await enviar(fixture);

    // Entonces no se envía e indica que es obligatoria
    http.expectNone(ruta);
    expect(errorEn(fixture, 'sucursalId')).toContain('obligatorio');
  });

  it('oculta la sucursal del administrador general', async () => {
    // Dado el rol de administrador general
    elegir(fixture, 'rol', 'Administrador general');

    // Cuando se guarda
    await enviar(fixture);

    // Entonces la sucursal no se muestra ni se envía
    expect(fixture.nativeElement.querySelector('#sucursalId')).toBeNull();
    expect(http.expectOne(ruta).request.body.sucursalId).toBeNull();
  });
});

describe('FormularioUsuario al modificar', () => {
  // HU-05 C1
  it('carga los datos y guarda la sucursal nueva sin cambiar la contraseña', async () => {
    // Dado un cajero del Centro abierto en el formulario
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '7' }) } },
        },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(FormularioUsuario);
    http.expectOne(`${environment.apiUrl}/sucursales`).flush([
      { id: 1, nombre: 'Centro', direccion: 'Zona 1' },
      { id: 2, nombre: 'Norte', direccion: 'Zona 2' },
    ]);
    http.expectOne(`${environment.apiUrl}/usuarios`).flush([
      {
        id: 7,
        nombreCompleto: 'Juan Pérez',
        nombreUsuario: 'jperez',
        rol: 'CAJERO',
        activo: true,
        sucursalId: 1,
        sucursal: 'Centro',
      },
    ]);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('#nombreUsuario').value).toBe('jperez');

    // Cuando se le cambia a la sucursal Norte
    elegir(fixture, 'sucursalId', 'Norte');
    await enviar(fixture);

    // Entonces se guarda la sucursal nueva y la contraseña va vacía
    const solicitud = http.expectOne(`${environment.apiUrl}/usuarios/7`);
    expect(solicitud.request.method).toBe('PUT');
    expect(solicitud.request.body).toMatchObject({ contrasena: '', sucursalId: 2 });
  });
});
