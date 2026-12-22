import { Routes } from '@angular/router';

import { Estructura } from './componentes/estructura/estructura';

export const routes: Routes = [
  {
    path: '',
    component: Estructura,
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'FarmaRed',
        loadComponent: () => import('./componentes/inicio/inicio').then((m) => m.Inicio),
      },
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
