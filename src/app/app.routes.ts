import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'FarmaRed',
    loadComponent: () => import('./componentes/inicio/inicio').then((m) => m.Inicio),
  },
  { path: '**', redirectTo: '' },
];
