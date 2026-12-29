import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Traslado } from '../../servicios/traslados.service';
import { EnviosTraslados } from './envios-traslados';

describe('EnviosTraslados', () => {
  const ruta = `${environment.apiUrl}/traslados`;
  const traslado: Traslado = {
    id: 7,
    productoId: 3,
    producto: 'Amoxicilina',
    origenId: 2,
    origen: 'Norte',
    destinoId: 1,
    destino: 'Centro',
    cantidad: 20,
    estado: 'APROBADO',
  };
  let fixture: ComponentFixture<EnviosTraslados>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [EnviosTraslados],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(EnviosTraslados);
  });

  afterEach(() => http.verify());

  const texto = (): string => fixture.nativeElement.textContent;

  async function recibir(contenido: Traslado[]): Promise<void> {
    const consulta = http.expectOne(
      (solicitud) => solicitud.method === 'GET' && solicitud.url === `${ruta}/envios`,
    );
    consulta.flush({ contenido, totalElementos: contenido.length, totalPaginas: 1, pagina: 0, tamanio: 10 });
    await fixture.whenStable();
  }

  it('muestra los traslados aprobados de la sucursal', async () => {
    await recibir([traslado]);

    expect(texto()).toContain('Amoxicilina');
    expect(texto()).toContain('20');
    expect(texto()).toContain('Centro');
    expect(texto()).toContain('Aprobado');
  });

  // HU-24 C1
  it('marca un traslado como enviado y lo retira de la lista', async () => {
    await recibir([traslado]);

    (fixture.nativeElement.querySelector('button') as HTMLButtonElement).click();
    const envio = http.expectOne({ url: `${ruta}/7/envio`, method: 'PATCH' });
    fixture.detectChanges();
    expect((fixture.nativeElement.querySelector('button') as HTMLButtonElement).disabled).toBe(true);
    envio.flush({ ...traslado, estado: 'ENVIADO' });
    await fixture.whenStable();

    expect(texto()).toContain('El traslado quedó enviado: 20 unidades de Amoxicilina para Centro.');
    expect(texto()).toContain('No hay traslados aprobados por enviar.');
  });

  // HU-24 C2
  it('muestra el rechazo de la API y actualiza la lista', async () => {
    await recibir([traslado]);

    (fixture.nativeElement.querySelector('button') as HTMLButtonElement).click();
    http.expectOne(`${ruta}/7/envio`).flush(
      { codigo: 'ESTADO_TRASLADO_INVALIDO', mensaje: 'Primero debe aprobarse.', campos: {} },
      { status: 409, statusText: 'Conflict' },
    );
    const consulta = http.expectOne((solicitud) => solicitud.method === 'GET' && solicitud.url === `${ruta}/envios`);
    consulta.flush({ contenido: [], totalElementos: 0, totalPaginas: 0, pagina: 0, tamanio: 10 });
    await fixture.whenStable();

    expect(texto()).toContain('Primero debe aprobarse.');
  });
});
