import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';

import { MaterialModule } from '../../../../shared/material/material.module';
import { ProductoResumen } from '../../models/catalogo.models';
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

  readonly productos = signal<ProductoResumen[]>([]);
  readonly cargando = signal(true);
  readonly error = signal(false);
  readonly tiendaId = Number(this.route.snapshot.paramMap.get('tiendaId'));

  ngOnInit(): void {
    this.cargarProductos();
  }

  cargarProductos(): void {
    this.cargando.set(true);
    this.error.set(false);
    this.catalogoApi.obtenerProductos(this.tiendaId)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (productos) => this.productos.set(productos),
        error: () => this.error.set(true),
      });
  }

  agregarProducto(producto: ProductoResumen): void {
    this.snackBar.open(`${producto.nombre} se agregó al pedido`, 'Cerrar', {
      duration: 2800,
    });
  }
}
