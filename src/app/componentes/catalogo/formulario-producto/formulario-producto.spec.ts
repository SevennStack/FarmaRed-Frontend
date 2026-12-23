import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';

import { environment } from '../../../../environments/environment';
import { enviar, errorEn, escribir } from '../../../pruebas';
import { FormularioProducto } from './formulario-producto';

const ruta = `${environment.apiUrl}/productos`;

describe('FormularioProducto al registrar', () => {
  let fixture: ComponentFixture<FormularioProducto>;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FormularioProducto);
    await fixture.whenStable();
    escribir(fixture, 'codigo', 'MED-001');
    escribir(fixture, 'nombre', 'Amoxicilina');
    escribir(fixture, 'presentacion', 'Caja de 21');
    escribir(fixture, 'categoria', 'Antibióticos');
    escribir(fixture, 'precio', '48.00');
    escribir(fixture, 'existenciaMinima', '10');
  });

  async function rechazar(status: number, campos: Record<string, string>, mensaje: string) {
    await enviar(fixture);
    http.expectOne(ruta).flush({ codigo: 'X', mensaje, campos }, { status, statusText: 'Error' });
    await fixture.whenStable();
  }

  // HU-06 C1
  it('guarda un producto con todos sus datos', async () => {
    // Dado el formulario lleno, con receta obligatoria
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture.nativeElement.querySelector('[type=checkbox]').click();

    // Cuando se guarda
    await enviar(fixture);

    // Entonces se envían todos los datos y vuelve a la lista
    const solicitud = http.expectOne(ruta);
    expect(solicitud.request.body).toEqual({
      codigo: 'MED-001',
      nombre: 'Amoxicilina',
      presentacion: 'Caja de 21',
      precio: 48,
      categoria: 'Antibióticos',
      requiereReceta: true,
      existenciaMinima: 10,
    });
    solicitud.flush({});
    expect(navegar.mock.calls[0][0]).toBe('/productos');
  });

  it('muestra en la vista previa lo que se escribe', async () => {
    // Dado el formulario lleno, cuando se actualiza la pantalla
    await fixture.whenStable();

    // Entonces la vista previa muestra lo escrito
    const vista = fixture.nativeElement.querySelector('app-vitrina').textContent;
    for (const dato of ['Amoxicilina', 'Caja de 21', 'MED-001', 'Antibióticos', 'Q48.00']) {
      expect(vista).toContain(dato);
    }
  });

  // HU-06 C2
  it('muestra que el código ya existe y conserva lo escrito', async () => {
    // Dado un código que ya existe, cuando se guarda y la API lo rechaza
    await rechazar(409, {}, 'El código de producto ya existe.');

    // Entonces se ve el mensaje y se conserva lo escrito
    expect(fixture.nativeElement.querySelector('[role=alert]').textContent).toContain('ya existe');
    expect(fixture.nativeElement.querySelector('#nombre').value).toBe('Amoxicilina');
  });

  // HU-06 C3
  it('muestra en el campo que el precio debe ser mayor que cero, y deja corregirlo', async () => {
    // Dado un precio de cero
    const mensaje = 'El precio debe ser mayor que cero.';
    escribir(fixture, 'precio', '0');

    // Cuando se guarda y la API lo rechaza
    await rechazar(400, { precio: mensaje }, mensaje);

    // Entonces el mensaje se ve en el campo
    expect(errorEn(fixture, 'precio')).toContain(mensaje);

    // Cuando se corrige y se guarda otra vez
    escribir(fixture, 'precio', '5');
    await enviar(fixture);

    // Entonces se envía el precio nuevo
    expect(http.expectOne(ruta).request.body.precio).toBe(5);
  });

  it('no envía un precio mal escrito', async () => {
    // Dado un precio escrito con letras
    escribir(fixture, 'precio', 'veinte');

    // Cuando se guarda
    await enviar(fixture);

    // Entonces no se envía e indica cómo escribirlo
    http.expectNone(ruta);
    expect(errorEn(fixture, 'precio')).toContain('como 25.00');
  });
});

describe('FormularioProducto al modificar', () => {
  let fixture: ComponentFixture<FormularioProducto>;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '3' }) } },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FormularioProducto);
    http
      .expectOne((solicitud) => solicitud.url === ruta)
      .flush([
        {
          id: 3,
          codigo: 'MED-001',
          nombre: 'Amoxicilina',
          presentacion: 'Caja de 21',
          precio: 20,
          categoria: 'Antibióticos',
          requiereReceta: true,
          existenciaMinima: 10,
          activo: true,
        },
      ]);
    await fixture.whenStable();
  });

  // HU-07 C1
  it('carga los datos y guarda el precio nuevo', async () => {
    // Dado un producto de Q20.00 abierto en el formulario
    expect(fixture.nativeElement.querySelector('#precio').value).toBe('20.00');
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    // Cuando se le cambia el precio a Q25.00
    escribir(fixture, 'precio', '25');
    await enviar(fixture);

    // Entonces se guarda el precio nuevo y conserva la receta
    const solicitud = http.expectOne(`${ruta}/3`);
    expect(solicitud.request.method).toBe('PUT');
    expect(solicitud.request.body).toMatchObject({ precio: 25, requiereReceta: true });
  });

  // HU-07 C2
  it('indica que falta el nombre y no guarda', async () => {
    // Dado un producto abierto en el formulario, al que se le borra el nombre
    escribir(fixture, 'nombre', '');

    // Cuando se guarda
    await enviar(fixture);

    // Entonces no se envía e indica que es obligatorio
    http.expectNone(`${ruta}/3`);
    expect(errorEn(fixture, 'nombre')).toContain('obligatorio');
  });
});
