import { CurrencyPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';

import { TokenStorageService } from '../../../../core/auth/token-storage.service';
import { MaterialModule } from '../../../../shared/material/material.module';
import { ProductoResumen } from '../../../catalogo/models/catalogo.models';
import {
  ProductoDialogData,
  ProductoFormDialogComponent,
} from '../../components/producto-form-dialog/producto-form-dialog.component';
import { TiendaAdminApiService } from '../../services/tienda-admin-api.service';

@Component({
  selector: 'app-productos-gestion',
  imports: [MaterialModule, CurrencyPipe],
  template: `
    <section class="ud-page">
      <header class="ud-header">
        <div>
          <span class="ud-eyebrow">Catálogo del local</span>
          <h1>Productos de la tienda</h1>
          <p>Crea productos, carga su foto desde tu equipo y administra su disponibilidad.</p>
        </div>
        <button mat-flat-button type="button" (click)="abrirModal()">
          <mat-icon>add_box</mat-icon> Nuevo producto
        </button>
      </header>

      @if (cargando()) {
        <div class="ud-state-card"><mat-spinner diameter="40"></mat-spinner><p>Cargando catálogo…</p></div>
      } @else if (productos().length === 0) {
        <div class="ud-state-card">
          <mat-icon>inventory_2</mat-icon>
          <h2>No hay productos registrados</h2>
          <p>Agrega el primer producto para comenzar a recibir pedidos.</p>
          <button mat-flat-button type="button" (click)="abrirModal()">
            <mat-icon>add_box</mat-icon> Crear primer producto
          </button>
        </div>
      } @else {
        <div class="ud-grid-3">
          @for (prod of productos(); track prod.id) {
            <article class="ud-card item-card" [class.inactivo]="!prod.activo">
              <div class="thumb">
                @if (prod.urlImagen) {
                  <img [src]="prod.urlImagen" [alt]="prod.nombre">
                } @else {
                  <mat-icon>lunch_dining</mat-icon>
                }
                <span class="pill" [class.off]="!prod.activo">
                  {{ prod.activo ? 'Activo' : 'Pausado' }}
                </span>
              </div>

              <div class="item-body">
                <strong>{{ prod.nombre }}</strong>
                <p>{{ prod.descripcion || 'Sin descripción.' }}</p>
                <div class="price-stock-row">
                  <strong class="price">{{ prod.precioActual | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong>
                  <span
                    class="stock-badge"
                    [class.bajo]="prod.stock > 0 && prod.stock <= 5"
                    [class.agotado]="prod.stock <= 0"
                  >
                    {{ prod.stock <= 0 ? 'Agotado (0)' : 'Stock: ' + prod.stock + ' uds.' }}
                  </span>
                </div>
              </div>

              <div class="item-actions">
                <div class="quick-stock">
                  <button
                    mat-icon-button
                    type="button"
                    [disabled]="prod.stock <= 0"
                    (click)="ajustarStock(prod, -1)"
                    aria-label="Restar stock"
                  >
                    <mat-icon>remove</mat-icon>
                  </button>
                  <button
                    mat-icon-button
                    type="button"
                    (click)="ajustarStock(prod, 1)"
                    aria-label="Sumar stock"
                  >
                    <mat-icon>add</mat-icon>
                  </button>
                </div>
                <button mat-stroked-button type="button" (click)="abrirModal(prod)">
                  <mat-icon>edit</mat-icon> Editar
                </button>
                <button mat-button type="button" (click)="alternar(prod)">
                  <mat-icon>{{ prod.activo ? 'pause_circle' : 'play_circle' }}</mat-icon>
                  {{ prod.activo ? 'Pausar' : 'Activar' }}
                </button>
              </div>
            </article>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .item-card { padding: 0; overflow: hidden; display: flex; flex-direction: column; }
    .item-card.inactivo { opacity: 0.74; background: #f8fafc; }
    .thumb { position: relative; height: 170px; background: #edf3fc; color: #0866c7; display: grid; place-items: center; overflow: hidden; }
    .thumb img { width: 100%; height: 100%; object-fit: cover; }
    .thumb mat-icon { width: 54px; height: 54px; font-size: 54px; }
    .pill { position: absolute; top: 12px; right: 12px; padding: 4px 10px; border-radius: 999px; font-size: 0.74rem; font-weight: 700; background: #dcfce7; color: #15803d; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08); }
    .pill.off { background: #e2e8f0; color: #475569; }
    .item-body { padding: 16px 18px 10px; flex: 1; display: flex; flex-direction: column; gap: 6px; }
    .item-body p { margin: 0; color: #64748b; font-size: 0.86rem; flex: 1; }
    .price-stock-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 4px; }
    .price { font-size: 1.15rem; color: #073d77; }
    .stock-badge { padding: 3px 9px; border-radius: 999px; font-size: 0.75rem; font-weight: 700; background: #eaf2ff; color: #0866c7; }
    .stock-badge.bajo { background: #fef3c7; color: #b45309; }
    .stock-badge.agotado { background: #fee2e2; color: #b91c1c; }
    .item-actions { padding: 8px 18px 16px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .quick-stock { display: inline-flex; align-items: center; background: #f1f5f9; border-radius: 999px; }
  `,
})
export class ProductosGestionComponent implements OnInit {
  private readonly api = inject(TiendaAdminApiService);
  private readonly tokenStorage = inject(TokenStorageService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  private readonly tiendaId = this.tokenStorage.obtenerSesion()?.tiendaId ?? 0;

  readonly productos = signal<ProductoResumen[]>([]);
  readonly cargando = signal(true);

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    if (!this.tiendaId) return;
    this.cargando.set(true);
    this.api
      .listarProductosGestion(this.tiendaId)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe((res) => this.productos.set(res));
  }

  abrirModal(producto?: ProductoResumen): void {
    if (!this.tiendaId) return;
    const data: ProductoDialogData = { tiendaId: this.tiendaId, producto };
    const ref = this.dialog.open(ProductoFormDialogComponent, {
      data,
      width: '560px',
      maxWidth: '95vw',
      disableClose: true,
      autoFocus: 'first-tabbable',
    });

    ref.afterClosed().subscribe((resultado: ProductoResumen | null) => {
      if (resultado) {
        this.snackBar.open(
          producto ? 'Producto actualizado' : 'Producto creado con éxito',
          'Cerrar',
          { duration: 2600 },
        );
        this.cargar();
      }
    });
  }

  alternar(prod: ProductoResumen): void {
    this.api.cambiarDisponibilidadProducto(prod.id, !prod.activo).subscribe(() => {
      this.snackBar.open('Disponibilidad actualizada', 'Cerrar', { duration: 2200 });
      this.cargar();
    });
  }

  ajustarStock(prod: ProductoResumen, delta: number): void {
    const nuevo = Math.max(0, (prod.stock ?? 0) + delta);
    this.api.actualizarStockProducto(prod.id, nuevo).subscribe((actualizado) => {
      this.productos.update((lista) =>
        lista.map((item) => (item.id === actualizado.id ? actualizado : item)),
      );
    });
  }
}
