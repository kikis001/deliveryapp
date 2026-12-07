import { CurrencyPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';

import { MaterialModule } from '../../../../shared/material/material.module';
import { CartStore } from '../../../carrito/store/cart.store';
import { ProductoResumen, TiendaResumen } from '../../models/catalogo.models';
import { CatalogoApiService } from '../../services/catalogo-api.service';

@Component({
  selector: 'app-productos-tienda',
  imports: [MaterialModule, RouterLink, CurrencyPipe],
  templateUrl: './productos-tienda.component.html',
  styleUrl: './productos-tienda.component.css',
})
export class ProductosTiendaComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly catalogoApi = inject(CatalogoApiService);
  private readonly snackBar = inject(MatSnackBar);
  readonly cart = inject(CartStore);

  readonly tienda = signal<TiendaResumen | null>(null);
  readonly productos = signal<ProductoResumen[]>([]);
  readonly cargando = signal(true);
  readonly error = signal(false);
  readonly tiendaId = Number(this.route.snapshot.paramMap.get('tiendaId'));

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.cargando.set(true);
    this.error.set(false);
    forkJoin({
      tienda: this.catalogoApi.obtenerTienda(this.tiendaId),
      productos: this.catalogoApi.obtenerProductos(this.tiendaId),
    })
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ({ tienda, productos }) => {
          this.tienda.set(tienda);
          this.productos.set(productos);
        },
        error: () => this.error.set(true),
      });
  }

  agregarProducto(producto: ProductoResumen): void {
    if (this.cart.perteneceAOtraTienda(this.tiendaId)) {
      const reemplazar = window.confirm(
        `Tu carrito tiene productos de "${this.cart.tiendaNombre()}". ¿Deseas vaciarlo y pedir en esta tienda?`,
      );
      if (!reemplazar) {
        return;
      }
      this.cart.vaciar();
    }

    const nombreTienda = this.tienda()?.nombre ?? `Tienda #${this.tiendaId}`;
    const agregado = this.cart.agregarProducto(this.tiendaId, nombreTienda, producto);
    if (!agregado) {
      this.snackBar.open('No hay más unidades disponibles en stock', 'Cerrar', {
        duration: 2400,
      });
      return;
    }
    this.snackBar.open(`${producto.nombre} agregado al carrito`, 'Cerrar', {
      duration: 2200,
    });
  }

  cambiarCantidad(productoId: number, delta: number): void {
    const actual = this.cart.cantidadDeProducto(productoId);
    this.cart.actualizarCantidad(productoId, actual + delta);
  }
}
