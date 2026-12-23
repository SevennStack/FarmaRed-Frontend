import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { conSesion } from '../../pruebas';
import { Rol } from '../../servicios/autenticacion.service';
import { Estructura } from './estructura';

describe('Estructura', () => {
  async function abrirComo(rol: Rol): Promise<HTMLElement> {
    conSesion(rol);
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
    const fixture = TestBed.createComponent(Estructura);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  const opciones = (pantalla: HTMLElement) =>
    [...pantalla.querySelectorAll('nav a')].map((opcion) => opcion.textContent?.trim());

  // HU-01 C1 y HU-03 C1
  it.each<[Rol, string[]]>([
    ['CAJERO', ['Inicio', 'Nueva venta', 'Cierre de turno']],
    ['BODEGUERO', ['Inicio', 'Recepción de mercadería', 'Lotes', 'Traslados']],
    ['GERENTE', ['Inicio', 'Existencias', 'Alertas', 'Ventas', 'Traslados']],
    [
      'ADMINISTRADOR_GENERAL',
      ['Inicio', 'Productos', 'Proveedores', 'Sucursales', 'Usuarios', 'Reportes'],
    ],
  ])('muestra al %s solo sus opciones', async (rol, esperadas) => {
    // Dado un usuario con ese rol, cuando abre el sistema, entonces solo ve sus opciones
    expect(opciones(await abrirComo(rol))).toEqual(esperadas);
  });

  it('muestra el nombre, el rol y la sucursal', async () => {
    // Dado un cajero con sesión, cuando abre el sistema
    const encabezado = (await abrirComo('CAJERO')).querySelector('header')?.textContent;

    // Entonces ve su nombre, su rol y su sucursal
    expect(encabezado).toContain('Juan Pérez');
    expect(encabezado).toContain('Cajero, sucursal Centro');
  });
});
