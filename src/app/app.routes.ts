import { Routes } from '@angular/router';

import { authGuard } from './core/auth/auth.guard';
import { roleGuard } from './core/auth/role.guard';

const workspace = () =>
  import('./features/workspace/pages/workspace/workspace.component').then(
    (m) => m.WorkspaceComponent,
  );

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
        title: 'Productos',
        canActivate: [roleGuard],
        data: { roles: ['CLIENTE'] },
        loadComponent: () =>
          import('./features/catalogo/pages/productos-tienda/productos-tienda.component').then(
            (m) => m.ProductosTiendaComponent,
          ),
      },
      {
        path: 'pedidos',
        title: 'Pedidos',
        canActivate: [roleGuard],
        data: {
          roles: ['CLIENTE', 'ADMIN_TIENDA', 'EMPLEADO'],
          titulo: 'Pedidos',
          descripcion: 'Consulta y administra el estado de los pedidos.',
          icono: 'receipt_long',
          vacioTitulo: 'No hay pedidos para mostrar',
          vacioDescripcion: 'Los pedidos aparecerán aquí cuando exista actividad.',
        },
        loadComponent: workspace,
      },
      {
        path: 'direcciones',
        title: 'Direcciones',
        canActivate: [roleGuard],
        data: {
          roles: ['CLIENTE'], titulo: 'Mis direcciones',
          descripcion: 'Administra los lugares donde recibes tus pedidos.', icono: 'location_on',
          accion: 'Nueva dirección', accionIcono: 'add_location',
          vacioTitulo: 'Aún no tienes direcciones', vacioDescripcion: 'Agrega una dirección para agilizar tus próximos pedidos.',
        },
        loadComponent: workspace,
      },
      {
        path: 'pagos',
        title: 'Pagos y saldo',
        canActivate: [roleGuard],
        data: {
          roles: ['CLIENTE'], titulo: 'Pagos y saldo',
          descripcion: 'Consulta movimientos, cargos y abonos de tu cuenta.', icono: 'account_balance_wallet',
          vacioTitulo: 'No hay movimientos registrados', vacioDescripcion: 'Tus movimientos de deuda y pagos aparecerán aquí.',
        },
        loadComponent: workspace,
      },
      {
        path: 'productos',
        title: 'Productos',
        canActivate: [roleGuard],
        data: {
          roles: ['ADMIN_TIENDA', 'EMPLEADO'], titulo: 'Productos',
          descripcion: 'Administra el catálogo y la disponibilidad de la tienda.', icono: 'inventory_2',
          accion: 'Nuevo producto', accionIcono: 'add_box',
          vacioTitulo: 'No hay productos registrados', vacioDescripcion: 'Crea el primer producto para comenzar tu catálogo.',
        },
        loadComponent: workspace,
      },
      {
        path: 'horarios',
        title: 'Horarios',
        canActivate: [roleGuard],
        data: {
          roles: ['ADMIN_TIENDA'], titulo: 'Horarios de atención',
          descripcion: 'Configura los días y horas en que tu tienda está disponible.', icono: 'schedule',
          accion: 'Editar horarios', accionIcono: 'edit_calendar',
          vacioTitulo: 'Configura tus horarios', vacioDescripcion: 'Los horarios determinan cuándo aparece abierta tu tienda.',
        },
        loadComponent: workspace,
      },
      {
        path: 'empleados',
        title: 'Empleados',
        canActivate: [roleGuard],
        data: {
          roles: ['ADMIN_TIENDA'], titulo: 'Equipo de trabajo',
          descripcion: 'Administra los empleados asignados a tu tienda.', icono: 'groups',
          accion: 'Agregar empleado', accionIcono: 'person_add',
          vacioTitulo: 'No hay empleados asignados', vacioDescripcion: 'Agrega personas para colaborar en la operación.',
        },
        loadComponent: workspace,
      },
      {
        path: 'configuracion',
        title: 'Mi tienda',
        canActivate: [roleGuard],
        data: {
          roles: ['ADMIN_TIENDA'], titulo: 'Configuración de la tienda',
          descripcion: 'Actualiza datos de contacto, ubicación y disponibilidad.', icono: 'tune',
          accion: 'Editar tienda', accionIcono: 'edit',
          vacioTitulo: 'Información de la tienda', vacioDescripcion: 'Aquí podrás editar la información pública de tu tienda.',
        },
        loadComponent: workspace,
      },
      {
        path: 'entregas/disponibles',
        title: 'Entregas disponibles',
        canActivate: [roleGuard],
        data: {
          roles: ['REPARTIDOR'], titulo: 'Entregas disponibles',
          descripcion: 'Consulta pedidos cercanos listos para ser recogidos.', icono: 'near_me',
          vacioTitulo: 'No hay entregas disponibles', vacioDescripcion: 'Las nuevas oportunidades aparecerán automáticamente.',
        },
        loadComponent: workspace,
      },
      {
        path: 'entregas/mias',
        title: 'Mis entregas',
        canActivate: [roleGuard],
        data: {
          roles: ['REPARTIDOR'], titulo: 'Mis entregas',
          descripcion: 'Administra recorridos activos y consulta tu historial.', icono: 'delivery_dining',
          vacioTitulo: 'No tienes entregas asignadas', vacioDescripcion: 'Acepta una entrega disponible para comenzar una ruta.',
        },
        loadComponent: workspace,
      },
      {
        path: 'ganancias',
        title: 'Ganancias',
        canActivate: [roleGuard],
        data: {
          roles: ['REPARTIDOR'], titulo: 'Ganancias',
          descripcion: 'Consulta ingresos y movimientos relacionados con tus entregas.', icono: 'payments',
          vacioTitulo: 'Aún no hay ganancias registradas', vacioDescripcion: 'Los ingresos aparecerán al completar entregas.',
        },
        loadComponent: workspace,
      },
      {
        path: 'perfil',
        title: 'Mi perfil',
        canActivate: [roleGuard],
        data: {
          roles: ['REPARTIDOR'], titulo: 'Mi perfil',
          descripcion: 'Consulta y actualiza tus datos personales.', icono: 'person',
          accion: 'Editar perfil', accionIcono: 'edit',
          vacioTitulo: 'Información personal', vacioDescripcion: 'Aquí podrás administrar la información de tu cuenta.',
        },
        loadComponent: workspace,
      },
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      { path: '**', redirectTo: 'home' },
    ],
  },
  { path: '**', redirectTo: 'auth/login' },
];
