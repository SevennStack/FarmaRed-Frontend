import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AutenticacionService } from './autenticacion.service';

/** Las pantallas internas piden una sesión iniciada. */
export const conSesionIniciada: CanActivateFn = () =>
  !!inject(AutenticacionService).sesion() || inject(Router).parseUrl('/inicio-sesion');

/** Quien ya inició sesión no necesita ver el inicio de sesión. */
export const sinSesionIniciada: CanActivateFn = () =>
  !inject(AutenticacionService).sesion() || inject(Router).parseUrl('/');
