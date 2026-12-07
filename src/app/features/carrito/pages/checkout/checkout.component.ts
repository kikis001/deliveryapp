import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { MaterialModule } from '../../../../shared/material/material.module';
import { MetodoPago } from '../../../../shared/models/pedido.models';
import {
  MapaSelectorComponent,
  SeleccionMapa,
} from '../../../../shared/ui/mapa-selector/mapa-selector.component';
import {
  DireccionesApiService,
  DireccionUsuarioItem,
} from '../../../direcciones/services/direcciones-api.service';
import { PedidosApiService } from '../../../pedidos/services/pedidos-api.service';
import { CartStore } from '../../store/cart.store';

@Component({
  selector: 'app-checkout',
  imports: [
    MaterialModule,
    ReactiveFormsModule,
    RouterLink,
    CurrencyPipe,
    MapaSelectorComponent,
  ],
  template: `
    <section class="ud-page">
      <header class="ud-header">
        <div>
          <span class="ud-eyebrow">Finalizar compra</span>
          <h1>Tu carrito y entrega</h1>
          <p>{{ cart.tiendaNombre() ? 'Pedido en ' + cart.tiendaNombre() : 'Revisa tus productos antes de confirmar.' }}</p>
        </div>
        <a mat-stroked-button routerLink="/tiendas">
          <mat-icon>storefront</mat-icon> Seguir explorando
        </a>
      </header>

      @if (cart.estaVacio()) {
        <div class="ud-state-card">
          <mat-icon>remove_shopping_cart</mat-icon>
          <h2>Tu carrito está vacío</h2>
          <p>Elige una tienda abierta y agrega tus productos favoritos.</p>
          <a mat-flat-button routerLink="/tiendas">Explorar tiendas</a>
        </div>
      } @else {
        <div class="checkout-layout">
          <div class="col-main">
            <div class="ud-card">
              <h3>1. Artículos del pedido</h3>
              @for (item of cart.items(); track item.productoId) {
                <div class="cart-line">
                  <div class="line-info">
                    <strong>{{ item.nombre }}</strong>
                    <small>{{ item.precioUnitario | currency:'MXN':'symbol-narrow':'1.2-2' }} c/u</small>
                  </div>
                  <div class="line-actions">
                    <button mat-icon-button type="button" (click)="cart.actualizarCantidad(item.productoId, item.cantidad - 1)">
                      <mat-icon>remove_circle_outline</mat-icon>
                    </button>
                    <span>{{ item.cantidad }}</span>
                    <button
                      mat-icon-button
                      type="button"
                      [disabled]="item.stockDisponible > 0 && item.cantidad >= item.stockDisponible"
                      (click)="cart.actualizarCantidad(item.productoId, item.cantidad + 1)"
                    >
                      <mat-icon>add_circle_outline</mat-icon>
                    </button>
                    <strong>{{ item.precioUnitario * item.cantidad | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong>
                  </div>
                </div>
              }
            </div>

            <div class="ud-card" [formGroup]="form">
              <h3>2. Ubicación de entrega (rango 8 km FES Aragón)</h3>

              @if (direcciones().length > 0) {
                <div class="mode-toggle">
                  <button mat-stroked-button type="button" [class.activo]="!usarNuevaUbicacion()" (click)="cambiarModoUbicacion(false)">
                    <mat-icon>bookmark</mat-icon> Mis direcciones
                  </button>
                  <button mat-stroked-button type="button" [class.activo]="usarNuevaUbicacion()" (click)="cambiarModoUbicacion(true)">
                    <mat-icon>map</mat-icon> Elegir en mapa
                  </button>
                </div>
              }

              @if (!usarNuevaUbicacion() && direcciones().length > 0) {
                <mat-radio-group class="addr-list" [value]="direccionSeleccionadaId()" (change)="seleccionarGuardada($event.value)">
                  @for (dir of direcciones(); track dir.id) {
                    <mat-radio-button [value]="dir.id" class="addr-option">
                      <strong>{{ dir.alias }}</strong> — {{ dir.direccionTexto }}
                      <small>({{ dir.distanciaCentroKm }} km de FES Aragón)</small>
                    </mat-radio-button>
                  }
                </mat-radio-group>
              } @else {
                <mat-form-field appearance="outline" class="w-full">
                  <mat-label>Calle, edificio, salón o referencia exacta</mat-label>
                  <input matInput formControlName="direccionEntrega" maxlength="255" placeholder="Ej. Edificio A4 FES Aragón o Av. Rancho Seco 120">
                </mat-form-field>

                <app-mapa-selector
                  [latitud]="latManual()"
                  [longitud]="lngManual()"
                  altura="270px"
                  (coordenadasSeleccionadas)="alElegirMapa($event)"
                />
              }

              <h3 class="mt">3. Pago y detalles</h3>
              <div class="ud-grid-2">
                <mat-form-field appearance="outline">
                  <mat-label>Método de pago</mat-label>
                  <mat-select formControlName="metodoPago">
                    <mat-option value="EFECTIVO">Efectivo contra entrega</mat-option>
                    <mat-option value="TRANSFERENCIA">Transferencia</mat-option>
                    <mat-option value="CARGO_CUENTA">Cargo a mi cuenta</mat-option>
                  </mat-select>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Propina para el repartidor (MXN)</mat-label>
                  <input matInput type="number" min="0" step="5" formControlName="propina">
                </mat-form-field>
              </div>

              <mat-form-field appearance="outline" class="w-full">
                <mat-label>Notas para la tienda o el repartidor (opcional)</mat-label>
                <textarea matInput rows="2" formControlName="notasEntrega" maxlength="500"></textarea>
              </mat-form-field>
            </div>
          </div>

          <aside class="ud-card resumen-box">
            <h3>Resumen de pago</h3>
            <div class="sum-row"><span>Productos ({{ cart.totalArticulos() }})</span><strong>{{ cart.subtotal() | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong></div>
            <div class="sum-row"><span>Costo de envío</span><strong>{{ costoEnvio() | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong></div>
            <div class="sum-row"><span>Propina</span><strong>{{ propinaActual() | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong></div>
            <mat-divider></mat-divider>
            <div class="sum-row total"><span>Total</span><strong>{{ totalEstimado() | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong></div>

            <button
              mat-flat-button
              type="button"
              class="btn-confirm"
              [disabled]="enviando() || !ubicacionLista()"
              (click)="confirmarPedido()"
            >
              <mat-icon>check_circle</mat-icon>
              {{ enviando() ? 'Procesando pedido…' : 'Confirmar pedido' }}
            </button>
            <button mat-button type="button" (click)="cart.vaciar()">Vaciar carrito</button>
          </aside>
        </div>
      }
    </section>
  `,
  styles: `
    .checkout-layout { display: grid; grid-template-columns: 1fr 350px; gap: 20px; align-items: start; }
    .col-main { display: flex; flex-direction: column; gap: 18px; }
    h3 { margin: 0 0 14px; font-size: 1.05rem; }
    .mt { margin-top: 20px; }
    .w-full { width: 100%; }
    .cart-line { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid #f1f5f9; }
    .line-info strong { display: block; }
    .line-info small { color: #64748b; }
    .line-actions { display: flex; align-items: center; gap: 6px; }
    .mode-toggle { display: flex; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
    .mode-toggle button.activo { border-color: #0866c7; background: #eaf2ff; color: #0866c7; }
    .addr-list { display: flex; flex-direction: column; gap: 10px; }
    .addr-option { padding: 8px 10px; border: 1px solid #e2e8f0; border-radius: 12px; }
    .addr-option small { color: #64748b; margin-left: 6px; }
    .resumen-box { display: flex; flex-direction: column; gap: 12px; position: sticky; top: 84px; }
    .sum-row { display: flex; justify-content: space-between; font-size: 0.92rem; color: #334155; }
    .sum-row.total { font-size: 1.18rem; color: #0f172a; padding-top: 4px; }
    .btn-confirm { width: 100%; height: 46px; border-radius: 999px; }
    @media (max-width: 920px) { .checkout-layout { grid-template-columns: 1fr; } .resumen-box { position: static; } }
  `,
})
export class CheckoutComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly direccionesApi = inject(DireccionesApiService);
  private readonly pedidosApi = inject(PedidosApiService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  readonly cart = inject(CartStore);

  readonly direcciones = signal<DireccionUsuarioItem[]>([]);
  readonly direccionSeleccionadaId = signal<number | null>(null);
  readonly usarNuevaUbicacion = signal(false);

  readonly latManual = signal<number | null>(null);
  readonly lngManual = signal<number | null>(null);
  readonly manualEnZona = signal(false);

  readonly costoEnvio = signal(18);
  readonly enviando = signal(false);
  readonly propinaActual = signal(0);

  readonly form = this.fb.nonNullable.group({
    direccionEntrega: ['', Validators.maxLength(255)],
    metodoPago: ['EFECTIVO' as MetodoPago, Validators.required],
    propina: [0, [Validators.min(0)]],
    notasEntrega: [''],
  });

  readonly totalEstimado = computed(
    () => Number((this.cart.subtotal() + this.costoEnvio() + this.propinaActual()).toFixed(2)),
  );

  readonly ubicacionLista = computed(() => {
    if (!this.usarNuevaUbicacion() && this.direccionSeleccionadaId() !== null) {
      return true;
    }
    return this.latManual() !== null && this.lngManual() !== null && this.manualEnZona();
  });

  constructor() {
    this.form.controls.propina.valueChanges.subscribe((val) => {
      const n = Number(val);
      this.propinaActual.set(Number.isFinite(n) && n > 0 ? n : 0);
    });
  }

  ngOnInit(): void {
    this.direccionesApi.listar().subscribe({
      next: (lista) => {
        this.direcciones.set(lista);
        if (lista.length === 0) {
          this.usarNuevaUbicacion.set(true);
        } else {
          const principal = lista.find((d) => d.esPrincipal) ?? lista[0];
          this.seleccionarGuardada(principal.id);
        }
      },
      error: () => this.usarNuevaUbicacion.set(true),
    });
  }

  cambiarModoUbicacion(manual: boolean): void {
    this.usarNuevaUbicacion.set(manual);
  }

  seleccionarGuardada(id: number): void {
    this.direccionSeleccionadaId.set(id);
    const dir = this.direcciones().find((d) => d.id === id);
    if (dir && this.cart.tiendaId()) {
      this.cotizar(this.cart.tiendaId()!, dir.latitud, dir.longitud);
    }
  }

  alElegirMapa(sel: SeleccionMapa): void {
    this.latManual.set(sel.latitud);
    this.lngManual.set(sel.longitud);
    this.manualEnZona.set(sel.dentroDeZona);
    if (sel.dentroDeZona && this.cart.tiendaId()) {
      this.cotizar(this.cart.tiendaId()!, sel.latitud, sel.longitud);
    }
  }

  confirmarPedido(): void {
    const tiendaId = this.cart.tiendaId();
    if (!tiendaId || this.cart.estaVacio()) return;

    const raw = this.form.getRawValue();
    if (this.usarNuevaUbicacion() && !raw.direccionEntrega.trim()) {
      this.snackBar.open('Escribe la dirección o referencia de entrega', 'Cerrar', { duration: 3000 });
      return;
    }

    this.enviando.set(true);
    this.pedidosApi
      .crear({
        tiendaId,
        direccionId: this.usarNuevaUbicacion() ? null : this.direccionSeleccionadaId(),
        direccionEntrega: this.usarNuevaUbicacion() ? raw.direccionEntrega.trim() : null,
        latitudEntrega: this.usarNuevaUbicacion() ? this.latManual() : null,
        longitudEntrega: this.usarNuevaUbicacion() ? this.lngManual() : null,
        metodoPago: raw.metodoPago,
        propina: this.propinaActual(),
        notasEntrega: raw.notasEntrega.trim() || null,
        items: this.cart.items().map((i) => ({
          productoId: i.productoId,
          cantidad: i.cantidad,
        })),
      })
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe((creado) => {
        this.cart.vaciar();
        this.snackBar.open(`Pedido #${creado.id} registrado con éxito`, 'Ver', { duration: 3500 });
        void this.router.navigate(['/pedidos', creado.id]);
      });
  }

  private cotizar(tiendaId: number, lat: number, lng: number): void {
    this.pedidosApi.cotizarEnvio(tiendaId, lat, lng).subscribe({
      next: (res) => this.costoEnvio.set(res.costoEnvio),
    });
  }
}
