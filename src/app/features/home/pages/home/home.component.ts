import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { RolUsuario } from '../../../../core/auth/auth.types';
import { TokenStorageService } from '../../../../core/auth/token-storage.service';
import { MaterialModule } from '../../../../shared/material/material.module';

interface AccionPrincipal {
  titulo: string;
  descripcion: string;
  icono: string;
  ruta: string;
}

const ACCIONES_POR_ROL: Record<RolUsuario, AccionPrincipal[]> = {
  CLIENTE: [
    { titulo: 'Explorar tiendas', descripcion: 'Encuentra tiendas abiertas cerca de ti.', icono: 'storefront', ruta: '/tiendas' },
    { titulo: 'Mis pedidos', descripcion: 'Consulta el avance y tu historial.', icono: 'receipt_long', ruta: '/pedidos' },
    { titulo: 'Mis direcciones', descripcion: 'Administra tus lugares de entrega.', icono: 'location_on', ruta: '/direcciones' },
  ],
  ADMIN_TIENDA: [
    { titulo: 'Gestionar pedidos', descripcion: 'Revisa y actualiza pedidos entrantes.', icono: 'receipt_long', ruta: '/pedidos' },
    { titulo: 'Administrar productos', descripcion: 'Actualiza precios y disponibilidad.', icono: 'inventory_2', ruta: '/productos' },
    { titulo: 'Reportes (PDF / Excel / Word)', descripcion: 'Descarga reportes de ventas y entregas.', icono: 'assessment', ruta: '/reportes' },
    { titulo: 'Equipo de empleados', descripcion: 'Registra y administra a tu personal.', icono: 'groups', ruta: '/empleados' },
  ],
  EMPLEADO: [
    { titulo: 'Pedidos pendientes', descripcion: 'Atiende la cola de preparación.', icono: 'receipt_long', ruta: '/pedidos' },
    { titulo: 'Consultar catálogo', descripcion: 'Revisa productos y disponibilidad.', icono: 'inventory_2', ruta: '/productos' },
  ],
  REPARTIDOR: [
    { titulo: 'Entregas disponibles', descripcion: 'Encuentra pedidos listos para recoger.', icono: 'near_me', ruta: '/entregas/disponibles' },
    { titulo: 'Mis entregas', descripcion: 'Continúa tus recorridos asignados.', icono: 'delivery_dining', ruta: '/entregas/mias' },
    { titulo: 'Ver ganancias', descripcion: 'Consulta el resumen de tus entregas.', icono: 'payments', ruta: '/ganancias' },
  ],
};

@Component({
  selector: 'app-home',
  imports: [MaterialModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent {
  private readonly tokenStorage = inject(TokenStorageService);

  readonly sesion = this.tokenStorage.obtenerSesion();
  readonly rol = this.sesion?.rol ?? 'CLIENTE';
  readonly acciones = ACCIONES_POR_ROL[this.rol];
  readonly disponible = signal(false);

  alternarDisponibilidad(): void {
    this.disponible.update((valor) => !valor);
  }
}
