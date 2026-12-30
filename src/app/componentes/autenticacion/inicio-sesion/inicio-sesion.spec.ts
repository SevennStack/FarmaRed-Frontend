import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { environment } from '../../../../environments/environment';
import { InicioSesion } from './inicio-sesion';

describe('InicioSesion', () => {
  const ruta = `${environment.apiUrl}/autenticacion/inicio`;
  let fixture: ComponentFixture<InicioSesion>;
  let http: HttpTestingController;

  const pantalla = (): HTMLElement => fixture.nativeElement;

  async function enviar(usuario: string, contrasena: string): Promise<void> {
    const escribir = (id: string, valor: string) => {
      const control = pantalla().querySelector<HTMLInputElement>('#' + id)!;
      control.value = valor;
      control.dispatchEvent(new Event('input'));
    };
    escribir('nombreUsuario', usuario);
    escribir('contrasena', contrasena);
    pantalla().querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(InicioSesion);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('no envía el formulario con campos vacíos', async () => {
    // Dados los dos campos vacíos, cuando se envía el formulario
    await enviar('  ', '');

    // Entonces no se llama a la API y los dos quedan marcados
    http.expectNone(ruta);
    expect(pantalla().querySelectorAll('[aria-invalid=true]').length).toBe(2);
  });

  it('abre el sistema con los datos correctos', async () => {
    // Dado un cajero registrado
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    // Cuando inicia sesión con sus datos correctos
    await enviar('jperez', 'una-clave');
    http.expectOne(ruta).flush({
      token: 'token',
      nombreCompleto: 'Juan Pérez',
      rol: 'CAJERO',
      sucursal: 'Centro',
    });

    // Entonces entra al sistema
    expect(navegar).toHaveBeenCalledWith('/');
  });

  // HU-01 C3 y C4
  it.each([
    [401, 'El usuario o la contraseña no son válidos.'],
    [403, 'Tu usuario está inactivo. Consulta con el administrador general.'],
  ])('muestra el mensaje de la API cuando responde %i', async (status, mensaje) => {
    // Dado un usuario que la API rechaza, cuando intenta iniciar sesión
    await enviar('jperez', 'una-clave');
    http.expectOne(ruta).flush({ codigo: 'X', mensaje }, { status, statusText: 'Error' });
    await fixture.whenStable();

    // Entonces ve el mensaje de la API
    expect(pantalla().querySelector('[role=alert]')?.textContent).toContain(mensaje);
  });

  it('avisa cuando no hay conexión', async () => {
    // Dada una API que no responde, cuando se intenta iniciar sesión
    await enviar('jperez', 'una-clave');
    http.expectOne(ruta).error(new ProgressEvent('error'));
    await fixture.whenStable();

    // Entonces avisa que no se pudo conectar
    expect(pantalla().querySelector('[role=alert]')?.textContent).toContain('No se pudo conectar');
  });
});
