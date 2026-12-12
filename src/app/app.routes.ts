import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'productos', pathMatch: 'full' },
  {
    path: 'productos',
    title: 'Catálogo | FarmaStock',
    loadComponent: () => import('./productos-lista/productos-lista').then((m) => m.ProductosLista),
  },
  { path: '**', redirectTo: 'productos' },
];
