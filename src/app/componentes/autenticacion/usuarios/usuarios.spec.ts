import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../../../environments/environment';
import { pulsar } from '../../../pruebas';
import { Usuarios } from './usuarios';

describe('Usuarios', () => {
  const ruta = `${environment.apiUrl}/usuarios`;
  const administrador = {
    id: 1,
    nombreCompleto: 'Administrador general',
    nombreUsuario: 'admin',
    rol: 'ADMINISTRADOR_GENERAL',
    activo: true,
    sucursalId: null,
    sucursal: null,
  };
  let fixture: ComponentFixture<Usuarios>;
  let http: HttpTestingController;

  beforeEach(async () => {
    // jsdom no implementa los diálogos
    HTMLDialogElement.prototype.showModal ??= () => undefined;
    HTMLDialogElement.prototype.close ??= () => undefined;
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Usuarios);
    http.expectOne(ruta).flush([administrador]);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  async function desactivar() {
    const pantalla: HTMLElement = fixture.nativeElement;
    await pulsar(fixture, 'Desactivar');
    http.expectNone(`${ruta}/1/desactivacion`);
    pantalla.querySelector<HTMLButtonElement>('dialog .boton-peligro')!.click();
    return http.expectOne(`${ruta}/1/desactivacion`);
  }

  // HU-05 C2
  it('desactiva después de confirmar y actualiza la lista', async () => {
    // Dado un usuario activo, cuando se confirma su desactivación
    (await desactivar()).flush({ ...administrador, activo: false });
    await fixture.whenStable();

    // Entonces aparece inactivo y ya no se puede desactivar
    expect(fixture.nativeElement.querySelector('.estado').textContent).toBe('Inactivo');
    expect(fixture.nativeElement.querySelector('app-detalle').textContent).not.toContain(
      'Desactivar',
    );
  });

  // HU-05 C3
  it('muestra el aviso del último administrador', async () => {
    // Dado el último administrador activo, cuando la API rechaza su desactivación
    (await desactivar()).flush(
      { mensaje: 'Debe quedar al menos un administrador general activo.' },
      { status: 409, statusText: 'Conflict' },
    );
    await fixture.whenStable();

    // Entonces se ve el aviso y sigue activo
    expect(fixture.nativeElement.querySelector('[role=alert]').textContent).toContain(
      'al menos un',
    );
    expect(fixture.nativeElement.querySelector('.estado').textContent).toBe('Activo');
  });

  it('muestra en el detalle lo que puede usar el usuario', () => {
    // Dado un administrador general en la lista, cuando se ve su detalle
    const detalle = fixture.nativeElement.querySelector('app-detalle').textContent;

    // Entonces indica su rol y las pantallas que puede usar
    expect(detalle).toContain('Administrador general');
    expect(detalle).toContain('Productos, Proveedores, Sucursales, Usuarios, Reportes');
  });

  it('cancelar no cambia nada', async () => {
    // Dado un usuario activo, cuando se cancela su desactivación
    await pulsar(fixture, 'Desactivar');
    await pulsar(fixture, 'Cancelar');

    // Entonces no se envía nada y sigue activo
    http.expectNone(`${ruta}/1/desactivacion`);
    expect(fixture.nativeElement.querySelector('.estado').textContent).toBe('Activo');
  });
});
