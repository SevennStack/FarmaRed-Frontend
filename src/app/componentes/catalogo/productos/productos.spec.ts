import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../../../environments/environment';
import { elegir, escribir, pulsar, simularDialogos } from '../../../pruebas';
import { Productos } from './productos';

describe('Productos', () => {
  const ruta = `${environment.apiUrl}/productos`;
  const amoxicilina = {
    id: 1,
    codigo: 'MED-001',
    nombre: 'Amoxicilina',
    presentacion: 'Caja de 21',
    precio: 48,
    categoria: 'Antibióticos',
    requiereReceta: true,
    existenciaMinima: 10,
    activo: true,
  };
  let fixture: ComponentFixture<Productos>;
  let http: HttpTestingController;

  const pantalla = (): HTMLElement => fixture.nativeElement;

  /** Espera la pausa de la búsqueda y devuelve la solicitud. */
  const busqueda = (): Promise<TestRequest> =>
    vi.waitFor(() => http.expectOne((solicitud) => solicitud.url === ruta));

  beforeEach(async () => {
    simularDialogos();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Productos);
    http.expectOne(`${ruta}/categorias`).flush(['Analgésicos', 'Antibióticos']);
    (await busqueda()).flush([amoxicilina]);
    await fixture.whenStable();
  });

  // HU-09 C1
  it('busca por texto y muestra los datos y el estado', async () => {
    // Dada la lista de productos, cuando se busca por parte del nombre
    escribir(fixture, 'texto', 'amox');
    const solicitud = await busqueda();

    // Entonces se consulta con ese texto y se ven los datos y el estado
    expect(solicitud.request.params.get('texto')).toBe('amox');
    solicitud.flush([{ ...amoxicilina, activo: false }]);
    await fixture.whenStable();

    const fila = pantalla().querySelector('tbody tr')!.textContent;
    const detalle = pantalla().querySelector('app-detalle')!.textContent;
    for (const dato of ['MED-001', 'Amoxicilina', 'Caja de 21', 'Q48.00', 'Sí', 'Inactivo']) {
      expect(fila).toContain(dato);
      expect(detalle).toContain(dato);
    }
    expect(detalle).toContain('Existencia mínima10');
  });

  // HU-09 C2
  it('filtra por categoría', async () => {
    // Dada la lista de productos, cuando se elige una categoría
    elegir(fixture, 'categoria', 'Antibióticos');

    // Entonces se consulta solo esa categoría
    expect((await busqueda()).request.params.get('categoria')).toBe('Antibióticos');
  });

  // HU-09 C3
  it('avisa cuando no hay resultados', async () => {
    // Dado un texto que ningún producto tiene, cuando se busca
    escribir(fixture, 'texto', 'xyz');
    (await busqueda()).flush([]);
    await fixture.whenStable();

    // Entonces avisa que no hay resultados
    expect(pantalla().querySelector('table')).toBeNull();
    expect(pantalla().querySelector('[role=status]')?.textContent).toContain('No hay resultados');
  });

  it('muestra en el detalle el producto que se elige en la lista', async () => {
    // Dados dos productos en la lista, con el primero en el detalle
    const paracetamol = { ...amoxicilina, id: 2, codigo: 'MED-002', nombre: 'Paracetamol' };
    escribir(fixture, 'texto', 'a');
    (await busqueda()).flush([amoxicilina, paracetamol]);
    await fixture.whenStable();
    const detalle = pantalla().querySelector('app-detalle')!;
    expect(detalle.querySelector('h2')?.textContent).toBe('Amoxicilina');

    // Cuando se elige el segundo
    await pulsar(fixture, 'Paracetamol');

    // Entonces el detalle muestra el segundo
    expect(detalle.querySelector('h2')?.textContent).toBe('Paracetamol');
    expect(detalle.querySelector('a')?.getAttribute('href')).toBe('/productos/2/modificar');
    expect(pantalla().querySelector('.elegida')?.textContent).toContain('MED-002');
  });

  // HU-08 C1
  it('da de baja después de confirmar y conserva el producto en la lista', async () => {
    // Dado un producto activo, cuando se confirma su baja
    await pulsar(fixture, 'Dar de baja');
    http.expectNone(`${ruta}/1/baja`);

    pantalla().querySelector<HTMLButtonElement>('dialog .boton-peligro')!.click();
    http.expectOne(`${ruta}/1/baja`).flush({ ...amoxicilina, activo: false });
    await fixture.whenStable();

    // Entonces sigue en la lista como inactivo
    expect(pantalla().querySelector('tbody .estado')?.textContent).toBe('Inactivo');
    expect(pantalla().querySelector('app-detalle')?.textContent).not.toContain('Dar de baja');
  });

  it('cancelar la baja no cambia nada', async () => {
    // Dado un producto activo, cuando se cancela su baja
    await pulsar(fixture, 'Dar de baja');
    await pulsar(fixture, 'Cancelar');

    // Entonces no se envía nada y sigue activo
    http.expectNone(`${ruta}/1/baja`);
    expect(pantalla().querySelector('tbody .estado')?.textContent).toBe('Activo');
  });
});
