import { Routes } from '@angular/router';

export const AUTH_ROUTES: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login/login.component').then((m) => m.LoginComponent),
    title: 'Iniciar sesion | Delivery',
  },
  {
    path: 'registro',
    loadComponent: () =>
      import('./pages/registro/registro.component').then(
        (m) => m.RegistroComponent,
      ),
    title: 'Crear cuenta | Delivery',
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login',
  },
];
