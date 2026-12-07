import { Routes } from '@angular/router';

import { authGuard } from './core/auth/auth.guard';
import { roleGuard } from './core/auth/role.guard';

export const routes: Routes = [
  {
    path: 'auth',
    loadChildren: () =>
      import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layout/app-shell/app-shell.component').then(
        (m) => m.AppShellComponent,
      ),
    children: [
      {
        path: 'home',
        title: 'Inicio',
        loadComponent: () =>
          import('./features/home/pages/home/home.component').then(
            (m) => m.HomeComponent,
          ),
      },
      {
        path: 'tiendas',
        title: 'Tiendas abiertas',
        canActivate: [roleGuard],
        data: { roles: ['CLIENTE'] },
        loadComponent: () =>
          import('./features/catalogo/pages/tiendas/tiendas.component').then(
            (m) => m.TiendasComponent,
          ),
      },
      {
        path: 'tiendas/:tiendaId/productos',
        title: 'Productos de la tienda',
        canActivate: [roleGuard],
        data: { roles: ['CLIENTE'] },
        loadComponent: () =>
          import(
            './features/catalogo/pages/productos-tienda/productos-tienda.component'
          ).then((m) => m.ProductosTiendaComponent),
      },
      {
        path: 'checkout',
        title: 'Finalizar pedido',
        canActivate: [roleGuard],
        data: { roles: ['CLIENTE'] },
        loadComponent: () =>
          import('./features/carrito/pages/checkout/checkout.component').then(
            (m) => m.CheckoutComponent,
          ),
      },
      {
        path: 'pedidos',
        title: 'Pedidos',
        canActivate: [roleGuard],
        data: { roles: ['CLIENTE', 'ADMIN_TIENDA', 'EMPLEADO'] },
        loadComponent: () =>
          import(
            './features/pedidos/pages/pedidos-lista/pedidos-lista.component'
          ).then((m) => m.PedidosListaComponent),
      },
      {
        path: 'pedidos/:pedidoId',
        title: 'Seguimiento de pedido',
        canActivate: [roleGuard],
        data: { roles: ['CLIENTE', 'ADMIN_TIENDA', 'EMPLEADO', 'REPARTIDOR'] },
        loadComponent: () =>
          import(
            './features/pedidos/pages/pedido-detalle/pedido-detalle.component'
          ).then((m) => m.PedidoDetalleComponent),
      },
      {
        path: 'direcciones',
        title: 'Mis direcciones',
        canActivate: [roleGuard],
        data: { roles: ['CLIENTE'] },
        loadComponent: () =>
          import(
            './features/direcciones/pages/direcciones/direcciones.component'
          ).then((m) => m.DireccionesComponent),
      },
      {
        path: 'pagos',
        title: 'Pagos y saldo',
        canActivate: [roleGuard],
        data: { roles: ['CLIENTE'] },
        loadComponent: () =>
          import('./features/cuenta/pages/pagos/pagos.component').then(
            (m) => m.PagosComponent,
          ),
      },
      {
        path: 'productos',
        title: 'Productos de mi tienda',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN_TIENDA', 'EMPLEADO'] },
        loadComponent: () =>
          import(
            './features/tienda-admin/pages/productos-gestion/productos-gestion.component'
          ).then((m) => m.ProductosGestionComponent),
      },
      {
        path: 'horarios',
        title: 'Horarios de atención',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN_TIENDA'] },
        loadComponent: () =>
          import(
            './features/tienda-admin/pages/horarios-gestion/horarios-gestion.component'
          ).then((m) => m.HorariosGestionComponent),
      },
      {
        path: 'empleados',
        title: 'Empleados',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN_TIENDA'] },
        loadComponent: () =>
          import(
            './features/tienda-admin/pages/empleados-gestion/empleados-gestion.component'
          ).then((m) => m.EmpleadosGestionComponent),
      },
      {
        path: 'reportes',
        title: 'Reportes de la tienda',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN_TIENDA'] },
        loadComponent: () =>
          import(
            './features/tienda-admin/pages/reportes-tienda/reportes-tienda.component'
          ).then((m) => m.ReportesTiendaComponent),
      },
      {
        path: 'configuracion',
        title: 'Configuración de la tienda',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN_TIENDA'] },
        loadComponent: () =>
          import(
            './features/tienda-admin/pages/mi-tienda/mi-tienda.component'
          ).then((m) => m.MiTiendaComponent),
      },
      {
        path: 'entregas/disponibles',
        title: 'Entregas disponibles',
        canActivate: [roleGuard],
        data: { roles: ['REPARTIDOR'] },
        loadComponent: () =>
          import(
            './features/reparto/pages/entregas-disponibles/entregas-disponibles.component'
          ).then((m) => m.EntregasDisponiblesComponent),
      },
      {
        path: 'entregas/mias',
        title: 'Mis entregas',
        canActivate: [roleGuard],
        data: { roles: ['REPARTIDOR'] },
        loadComponent: () =>
          import(
            './features/reparto/pages/mis-entregas/mis-entregas.component'
          ).then((m) => m.MisEntregasComponent),
      },
      {
        path: 'ganancias',
        title: 'Ganancias',
        canActivate: [roleGuard],
        data: { roles: ['REPARTIDOR'] },
        loadComponent: () =>
          import('./features/reparto/pages/ganancias/ganancias.component').then(
            (m) => m.GananciasComponent,
          ),
      },
      {
        path: 'perfil',
        title: 'Mi perfil',
        loadComponent: () =>
          import('./features/cuenta/pages/perfil/perfil.component').then(
            (m) => m.PerfilComponent,
          ),
      },
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      { path: '**', redirectTo: 'home' },
    ],
  },
  { path: '**', redirectTo: 'auth/login' },
];
