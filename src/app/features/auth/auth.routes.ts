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
    path: 'verificar-correo',
    loadComponent: () =>
      import('./pages/verificar-correo/verificar-correo.component').then(
        (m) => m.VerificarCorreoComponent,
      ),
    title: 'Verificar correo | Delivery',
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login',
  },
];
