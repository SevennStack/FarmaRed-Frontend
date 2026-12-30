import { ComponentFixture } from '@angular/core/testing';

import { Rol, Sesion } from './servicios/autenticacion.service';

/* Funciones que usan las pruebas de varias pantallas. No se incluyen en la aplicación. */

/** Deja una sesión guardada. Se llama antes de crear el componente. */
export function conSesion(rol: Rol): Sesion {
  const sesion: Sesion = {
    token: 'token',
    nombreCompleto: 'Juan Pérez',
    rol,
    sucursal: rol === 'ADMINISTRADOR_GENERAL' ? null : 'Centro',
  };
  sessionStorage.setItem('farmared.sesion', JSON.stringify(sesion));
  return sesion;
}

type Pantalla = ComponentFixture<unknown>;

/** Escribe en el campo con ese id, como lo haría el usuario. */
export function escribir(pantalla: Pantalla, id: string, valor: string): void {
  const control: HTMLInputElement = pantalla.nativeElement.querySelector('#' + id);
  control.value = valor;
  control.dispatchEvent(new Event('input'));
}

/** Elige una opción de una lista por el texto que se ve. */
export function elegir(pantalla: Pantalla, id: string, texto: string): void {
  const lista: HTMLSelectElement = pantalla.nativeElement.querySelector('#' + id);
  lista.selectedIndex = [...lista.options].findIndex((opcion) => opcion.text.trim() === texto);
  lista.dispatchEvent(new Event('change'));
}

export async function enviar(pantalla: Pantalla): Promise<void> {
  pantalla.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
  await pantalla.whenStable();
}

/** Mensaje de error que se ve en ese campo. */
export function errorEn(pantalla: Pantalla, id: string): string {
  return pantalla.nativeElement.querySelector(`#${id}-nota.error`)?.textContent ?? '';
}

export async function pulsar(pantalla: Pantalla, texto: string): Promise<void> {
  const botones: HTMLElement[] = [...pantalla.nativeElement.querySelectorAll('button')];
  botones.find((boton) => boton.textContent?.trim() === texto)!.click();
  await pantalla.whenStable();
}

/** El navegador simulado de las pruebas no abre diálogos. */
export function simularDialogos(): void {
  HTMLDialogElement.prototype.showModal ??= () => undefined;
  HTMLDialogElement.prototype.close ??= () => undefined;
}
