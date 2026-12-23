import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { Inicio } from './inicio';

describe('Inicio', () => {
  let fixture: ComponentFixture<Inicio>;
  let http: HttpTestingController;

  const texto = () => fixture.nativeElement.querySelector('[role=status]').textContent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Inicio],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Inicio);
  });

  afterEach(() => http.verify());

  it('indica que la API responde', async () => {
    // Dada la pantalla de inicio, cuando la API responde
    http.expectOne(`${environment.apiUrl}/estado`).flush({ estado: 'activo' });
    await fixture.whenStable();

    // Entonces indica que funciona
    expect(texto()).toContain('responde correctamente');
  });

  it('indica el error cuando la API no responde', async () => {
    // Dada la pantalla de inicio, cuando la API no responde
    http.expectOne(`${environment.apiUrl}/estado`).error(new ProgressEvent('error'));
    await fixture.whenStable();

    // Entonces indica que no se pudo conectar
    expect(texto()).toContain('No se pudo conectar');
  });
});
