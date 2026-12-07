import { computed, Injectable, signal } from '@angular/core';

import { ProductoResumen } from '../../catalogo/models/catalogo.models';

export interface ItemCarrito {
  productoId: number;
  nombre: string;
  precioUnitario: number;
  urlImagen: string | null;
  cantidad: number;
  stockDisponible: number;
}

interface EstadoCarrito {
  tiendaId: number | null;
  tiendaNombre: string | null;
  items: ItemCarrito[];
}

const CLAVE_STORAGE = 'delivery_cart_v1';

@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly estado = signal<EstadoCarrito>(this.leerInicial());

  readonly tiendaId = computed(() => this.estado().tiendaId);
  readonly tiendaNombre = computed(() => this.estado().tiendaNombre);
  readonly items = computed(() => this.estado().items);

  readonly totalArticulos = computed(() =>
    this.estado().items.reduce((acc, it) => acc + it.cantidad, 0),
  );

  readonly subtotal = computed(() =>
    Number(
      this.estado()
        .items.reduce((acc, it) => acc + it.precioUnitario * it.cantidad, 0)
        .toFixed(2),
    ),
  );

  readonly estaVacio = computed(() => this.estado().items.length === 0);

  perteneceAOtraTienda(tiendaId: number): boolean {
    const actual = this.estado().tiendaId;
    return actual !== null && actual !== tiendaId && this.estado().items.length > 0;
  }

  agregarProducto(tiendaId: number, tiendaNombre: string, producto: ProductoResumen): boolean {
    const topeStock = Math.max(0, producto.stock ?? 0);
    if (topeStock <= 0) {
      return false;
    }

    const actual = this.estado();
    const baseItems =
      actual.tiendaId === null || actual.tiendaId === tiendaId ? [...actual.items] : [];

    const idx = baseItems.findIndex((i) => i.productoId === producto.id);
    if (idx >= 0) {
      if (baseItems[idx].cantidad >= Math.min(50, topeStock)) {
        return false;
      }
      baseItems[idx] = {
        ...baseItems[idx],
        stockDisponible: topeStock,
        cantidad: Math.min(50, topeStock, baseItems[idx].cantidad + 1),
      };
    } else {
      baseItems.push({
        productoId: producto.id,
        nombre: producto.nombre,
        precioUnitario: producto.precioActual,
        urlImagen: producto.urlImagen,
        cantidad: 1,
        stockDisponible: topeStock,
      });
    }

    this.persistir({ tiendaId, tiendaNombre, items: baseItems });
    return true;
  }

  actualizarCantidad(productoId: number, cantidad: number): void {
    if (cantidad <= 0) {
      this.eliminarProducto(productoId);
      return;
    }
    const actual = this.estado();
    const items = actual.items.map((it) => {
      if (it.productoId !== productoId) return it;
      const limite = it.stockDisponible > 0 ? Math.min(50, it.stockDisponible) : 50;
      return { ...it, cantidad: Math.min(limite, cantidad) };
    });
    this.persistir({ ...actual, items });
  }

  eliminarProducto(productoId: number): void {
    const actual = this.estado();
    const items = actual.items.filter((it) => it.productoId !== productoId);
    if (items.length === 0) {
      this.vaciar();
      return;
    }
    this.persistir({ ...actual, items });
  }

  vaciar(): void {
    this.persistir({ tiendaId: null, tiendaNombre: null, items: [] });
  }

  cantidadDeProducto(productoId: number): number {
    return this.estado().items.find((i) => i.productoId === productoId)?.cantidad ?? 0;
  }

  private persistir(nuevo: EstadoCarrito): void {
    this.estado.set(nuevo);
    try {
      localStorage.setItem(CLAVE_STORAGE, JSON.stringify(nuevo));
    } catch {
      // Ignorar errores de almacenamiento
    }
  }

  private leerInicial(): EstadoCarrito {
    try {
      const crudo = localStorage.getItem(CLAVE_STORAGE);
      if (!crudo) {
        return { tiendaId: null, tiendaNombre: null, items: [] };
      }
      const parsed = JSON.parse(crudo) as EstadoCarrito;
      if (!Array.isArray(parsed.items)) {
        return { tiendaId: null, tiendaNombre: null, items: [] };
      }
      return parsed;
    } catch {
      return { tiendaId: null, tiendaNombre: null, items: [] };
    }
  }
}
