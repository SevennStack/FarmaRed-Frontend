import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { AlertasLotes } from './alertas-lotes';

describe('Alertas de lotes', () => {
  const AMOXICILINA = {
    id: 3,
    productoId: 1,
    producto: 'Amoxicilina 500 mg',
    numero: 'AMO-01',
    cantidad: 18,
    fechaVencimiento: '2026-02-09',
    diasRestantes: 30,
    estado: 'POR_VENCER',
  };

  function abrir(): ComponentFixture<AlertasLotes> {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    return TestBed.createComponent(AlertasLotes);
  }

  const consulta = () =>
    TestBed.inject(HttpTestingController).expectOne(`${environment.apiUrl}/lotes/alertas`);

  async function abrirCon(alertas: object[]): Promise<HTMLElement> {
    const fixture = abrir();
    consulta().flush(alertas);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  /** Texto de cada celda, sin las líneas que solo se ven en pantallas angostas. */
  const celdas = (pantalla: HTMLElement) =>
    [...pantalla.querySelectorAll('tbody tr')].map((fila) =>
      [...fila.children].map((celda) => {
        const copia = celda.cloneNode(true) as HTMLElement;
        copia.querySelectorAll('.compacta').forEach((linea) => linea.remove());
        return copia.textContent?.trim();
      }),
    );

  // HU-14 C1
  it('muestra el producto, la cantidad y los días restantes', async () => {
    // Dado un lote que vence en 30 días, cuando se abren las alertas
    const pantalla = await abrirCon([AMOXICILINA]);

    // Entonces se ven sus datos y que está por vencer
    expect(celdas(pantalla)).toEqual([
      ['Amoxicilina 500 mg', 'AMO-01', '18', '2026-02-09', '30 días', 'Por vencer'],
    ]);
    expect(pantalla.querySelector('.estado-peligro')).toBeNull();
  });

  // HU-14 C3
  it('marca como vencido el lote que venció ayer', async () => {
    // Dado un lote que venció ayer, cuando se abren las alertas
    const pantalla = await abrirCon([{ ...AMOXICILINA, diasRestantes: -1, estado: 'VENCIDO' }]);

    // Entonces aparece como vencido y no como próximo a vencer
    expect(celdas(pantalla)[0].slice(-2)).toEqual(['Venció hace 1 día', 'Vencido']);
    expect(pantalla.querySelector('.estado-peligro')?.textContent).toBe('Vencido');
  });

  it('en pantallas angostas conserva el lote y el estado', async () => {
    // Dado un lote vencido, cuando se ocultan las columnas de su número y su estado
    const pantalla = await abrirCon([{ ...AMOXICILINA, diasRestantes: -1, estado: 'VENCIDO' }]);

    // Entonces siguen debajo del producto y de los días restantes
    const lineas = [...pantalla.querySelectorAll('tbody .compacta')].map((e) => e.textContent);
    expect(lineas).toEqual(['Lote AMO-01', 'Vencido']);
  });

  it.each([
    [-10, 'Venció hace 10 días'],
    [0, 'Vence hoy'],
    [1, '1 día'],
    [2, '2 días'],
  ])('con %i días restantes muestra «%s»', async (diasRestantes, texto) => {
    // Dado un lote con esos días restantes, cuando se abren las alertas, entonces se ven con palabras
    expect(celdas(await abrirCon([{ ...AMOXICILINA, diasRestantes }]))[0][4]).toBe(texto);
  });

  it('avisa cuando no hay lotes por vencer', async () => {
    // Dada una sucursal sin alertas, cuando se abre la pantalla, entonces lo indica sin mostrar la tabla
    const pantalla = await abrirCon([]);

    expect(pantalla.querySelector('.vacio')?.textContent).toContain('No hay lotes vencidos');
    expect(pantalla.querySelector('table')).toBeNull();
  });

  it('muestra el error de la API y no dice que no hay alertas', async () => {
    // Dada una falla de la API
    const fixture = abrir();
    consulta().flush(
      { codigo: 'OPERACION_NO_PERMITIDA', mensaje: 'Tu rol no permite hacer esta operación.' },
      { status: 403, statusText: 'Forbidden' },
    );

    // Cuando se muestra la pantalla
    await fixture.whenStable();

    // Entonces se ve el mensaje, y no el de la lista vacía
    const pantalla: HTMLElement = fixture.nativeElement;
    expect(pantalla.querySelector('[role=alert]')?.textContent).toContain('Tu rol no permite');
    expect(pantalla.querySelector('.vacio')).toBeNull();
  });
});
