import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { environment } from '../../../../environments/environment';
import { enviar, errorEn, escribir } from '../../../pruebas';
import { FormularioSucursal } from './formulario-sucursal';

describe('FormularioSucursal', () => {
  const ruta = `${environment.apiUrl}/sucursales`;
  let fixture: ComponentFixture<FormularioSucursal>;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FormularioSucursal);
    await fixture.whenStable();
    escribir(fixture, 'nombre', 'Oriente');
    escribir(fixture, 'direccion', 'Zona 8');
  });

  // HU-11 C1
  it('registra los datos y vuelve a la lista', async () => {
    // Dado el formulario lleno
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    // Cuando se guarda
    await enviar(fixture);

    // Entonces se envían los datos y vuelve a la lista
    const solicitud = http.expectOne(ruta);
    expect(solicitud.request.body).toEqual({ nombre: 'Oriente', direccion: 'Zona 8' });
    solicitud.flush({});
    expect(navegar.mock.calls[0][0]).toBe('/sucursales');
  });

  // HU-11 C3
  it('muestra que el dato ya existe', async () => {
    // Dado un nombre que ya existe, cuando se guarda y la API lo rechaza
    await enviar(fixture);
    http
      .expectOne(ruta)
      .flush(
        { mensaje: 'El nombre de la sucursal ya existe.' },
        { status: 409, statusText: 'Conflict' },
      );
    await fixture.whenStable();

    // Entonces se ve el mensaje
    expect(fixture.nativeElement.querySelector('[role=alert]').textContent).toContain('ya existe');
  });

  it('no envía un campo vacío', async () => {
    // Dado el nombre vacío
    escribir(fixture, 'nombre', ' ');

    // Cuando se guarda
    await enviar(fixture);

    // Entonces no se envía e indica que es obligatorio
    http.expectNone(ruta);
    expect(errorEn(fixture, 'nombre')).toContain('obligatorio');
  });
});
