import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';

import { environment } from '../../../environments/environment';
import { conSesion } from '../../pruebas';
import { Inicio } from './inicio';

describe('Inicio', () => {
  it('saluda al usuario y muestra solo sus opciones', async () => {
    // Dado un cajero con sesión
    conSesion('CAJERO');
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });

    // Cuando abre la pantalla de inicio
    const fixture = TestBed.createComponent(Inicio);
    await fixture.whenStable();

    // Entonces ve su nombre y solo las opciones de su rol
    const pantalla: HTMLElement = fixture.nativeElement;
    expect(pantalla.querySelector('h1')?.textContent).toContain('Juan Pérez');
    expect(
      [...pantalla.querySelectorAll('li')].map((opcion) => opcion.textContent?.trim()),
    ).toEqual(['Nueva venta', 'Cierre de turno']);
    // La API no le permite consultar los catálogos
    TestBed.inject(HttpTestingController).verify();
  });

  it('cuenta los registros para el administrador general y busca productos', async () => {
    // Dado un administrador general con sesión
    conSesion('ADMINISTRADOR_GENERAL');
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });

    // Cuando abre la pantalla de inicio y la API responde los registros
    const fixture = TestBed.createComponent(Inicio);
    const http = TestBed.inject(HttpTestingController);
    const responder = (recurso: string, registros: object[]) =>
      http
        .expectOne((solicitud) => solicitud.url === `${environment.apiUrl}/${recurso}`)
        .flush(registros);
    responder('productos', [
      { categoria: 'Antibióticos', activo: true },
      { categoria: 'Analgésicos', activo: true },
      { categoria: 'Analgésicos', activo: false },
    ]);
    responder('proveedores', [{}]);
    responder('sucursales', [{ id: 1, nombre: 'Centro' }]);
    responder('usuarios', [
      { sucursalId: 1, activo: true },
      { sucursalId: null, activo: true },
    ]);
    await fixture.whenStable();

    // Entonces ve cuántos hay de cada uno
    const pantalla: HTMLElement = fixture.nativeElement;
    const textos = (selector: string) =>
      [...pantalla.querySelectorAll(selector)].map((e) => e.textContent?.trim());
    expect(textos('.texto > span')).toEqual([
      '2 activos, 1 de baja',
      '1 en total',
      '1 en total',
      '2 activos',
    ]);
    expect(textos('dt')).toEqual(['Analgésicos', 'Antibióticos', 'Centro']);
    expect(textos('dd')).toEqual(['2', '1', '1 activo']);

    // Cuando busca un producto
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    pantalla.querySelector('input')!.value = ' amox ';
    pantalla.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));

    // Entonces se abre la lista de productos con ese texto
    expect(navegar).toHaveBeenCalledWith(['/productos'], { queryParams: { texto: 'amox' } });
  });
});
