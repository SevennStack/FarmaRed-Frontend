import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router } from '@angular/router';

import { OPCIONES } from '../opciones';
import { AutenticacionService } from './autenticacion.service';

/** Deja pasar solo si la pantalla pertenece a una opción del rol. La API vuelve a comprobarlo. */
export const conRolPermitido: CanActivateFn = (_ruta, estado) => {
  const rol = inject(AutenticacionService).sesion()?.rol;
  const seccion = '/' + estado.url.split(/[/?#]/)[1];
  const permitida = OPCIONES.some(
    (opcion) => opcion.ruta === seccion && !!rol && opcion.roles.includes(rol),
  );
  return permitida || inject(Router).parseUrl('/sin-permiso');
};

/** Para las pantallas del gerente en una opción que comparte con otro rol. */
export const soloGerente: CanMatchFn = () =>
  inject(AutenticacionService).sesion()?.rol === 'GERENTE';

/** Para las pantallas de salida de mercadería del bodeguero. */
export const soloBodeguero: CanMatchFn = () =>
  inject(AutenticacionService).sesion()?.rol === 'BODEGUERO';
