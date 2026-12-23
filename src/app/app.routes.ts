import { Routes } from '@angular/router';

import { Pendiente } from './componentes/comunes/pendiente';
import { Estructura } from './componentes/estructura/estructura';
import { OPCIONES } from './opciones';
import { conSesionIniciada, sinSesionIniciada } from './servicios/sesion.guard';

export const routes: Routes = [
  {
    path: 'inicio-sesion',
    title: 'Inicia sesión - FarmaRed',
    canActivate: [sinSesionIniciada],
    loadComponent: () =>
      import('./componentes/autenticacion/inicio-sesion/inicio-sesion').then((m) => m.InicioSesion),
  },
  {
    path: '',
    component: Estructura,
    canActivate: [conSesionIniciada],
    canActivateChild: [conSesionIniciada],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'FarmaRed',
        loadComponent: () => import('./componentes/inicio/inicio').then((m) => m.Inicio),
      },
      ...OPCIONES.map((opcion) => ({
        path: opcion.ruta.slice(1),
        title: `${opcion.texto} - FarmaRed`,
        data: { opcion },
        component: Pendiente,
      })),
      {
        path: 'guia-visual',
        title: 'Guía visual - FarmaRed',
        loadComponent: () =>
          import('./componentes/guia-visual/guia-visual').then((m) => m.GuiaVisual),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
