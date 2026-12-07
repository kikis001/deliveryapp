import { RolUsuario } from '../auth/auth.types';

export interface NavigationItem {
  etiqueta: string;
  icono: string;
  ruta: string;
}

export interface NavigationGroup {
  etiqueta: string;
  items: NavigationItem[];
}

export const NAVEGACION_POR_ROL: Record<RolUsuario, NavigationGroup[]> = {
  CLIENTE: [
    {
      etiqueta: 'Explorar',
      items: [
        { etiqueta: 'Inicio', icono: 'home', ruta: '/home' },
        { etiqueta: 'Tiendas', icono: 'storefront', ruta: '/tiendas' },
        { etiqueta: 'Mi carrito', icono: 'shopping_cart', ruta: '/checkout' },
      ],
    },
    {
      etiqueta: 'Mi actividad',
      items: [
        { etiqueta: 'Mis pedidos', icono: 'receipt_long', ruta: '/pedidos' },
        { etiqueta: 'Direcciones', icono: 'location_on', ruta: '/direcciones' },
        { etiqueta: 'Pagos y saldo', icono: 'account_balance_wallet', ruta: '/pagos' },
        { etiqueta: 'Mi perfil', icono: 'person', ruta: '/perfil' },
      ],
    },
  ],
  ADMIN_TIENDA: [
    {
      etiqueta: 'Operación',
      items: [
        { etiqueta: 'Resumen', icono: 'dashboard', ruta: '/home' },
        { etiqueta: 'Pedidos', icono: 'receipt_long', ruta: '/pedidos' },
        { etiqueta: 'Productos', icono: 'inventory_2', ruta: '/productos' },
        { etiqueta: 'Reportes', icono: 'assessment', ruta: '/reportes' },
      ],
    },
    {
      etiqueta: 'Administración',
      items: [
        { etiqueta: 'Horarios', icono: 'schedule', ruta: '/horarios' },
        { etiqueta: 'Empleados', icono: 'groups', ruta: '/empleados' },
        { etiqueta: 'Mi tienda', icono: 'tune', ruta: '/configuracion' },
      ],
    },
  ],
  EMPLEADO: [
    {
      etiqueta: 'Trabajo',
      items: [
        { etiqueta: 'Resumen', icono: 'dashboard', ruta: '/home' },
        { etiqueta: 'Pedidos', icono: 'receipt_long', ruta: '/pedidos' },
      ],
    },
    {
      etiqueta: 'Catálogo',
      items: [
        { etiqueta: 'Productos', icono: 'inventory_2', ruta: '/productos' },
      ],
    },
  ],
  REPARTIDOR: [
    {
      etiqueta: 'Reparto',
      items: [
        { etiqueta: 'Resumen', icono: 'dashboard', ruta: '/home' },
        { etiqueta: 'Disponibles', icono: 'near_me', ruta: '/entregas/disponibles' },
        { etiqueta: 'Mis entregas', icono: 'delivery_dining', ruta: '/entregas/mias' },
      ],
    },
    {
      etiqueta: 'Mi cuenta',
      items: [
        { etiqueta: 'Ganancias', icono: 'payments', ruta: '/ganancias' },
        { etiqueta: 'Perfil', icono: 'person', ruta: '/perfil' },
      ],
    },
  ],
};

export const ETIQUETAS_ROL: Record<RolUsuario, string> = {
  CLIENTE: 'Cliente',
  ADMIN_TIENDA: 'Administrador de tienda',
  EMPLEADO: 'Empleado',
  REPARTIDOR: 'Repartidor (Estudiante)',
};
