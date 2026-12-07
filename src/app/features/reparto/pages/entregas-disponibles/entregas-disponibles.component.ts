import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';

import { PedidoRealtimeService } from '../../../../core/realtime/pedido-realtime.service';
import { MaterialModule } from '../../../../shared/material/material.module';
import { EstadoPedidoChipComponent } from '../../../../shared/ui/estado-pedido-chip/estado-pedido-chip.component';
import {
  RepartoApiService,
  TiendaConPedidosReparto,
} from '../../services/reparto-api.service';

@Component({
  selector: 'app-entregas-disponibles',
  imports: [MaterialModule, CurrencyPipe, DatePipe, EstadoPedidoChipComponent],
  template: `
    <section class="ud-page">
      <header class="ud-header">
        <div>
          <span class="ud-eyebrow">Zona FES Aragón · Repartidores</span>
          <h1>Tiendas y pedidos disponibles</h1>
          <p>Elige libremente el pedido que quieras entregar según ubicación y ganancia.</p>
        </div>
        <button mat-stroked-button type="button" (click)="cargar()">
          <mat-icon>refresh</mat-icon> Actualizar bolsa
        </button>
      </header>

      @if (cargando()) {
        <div class="ud-state-card"><mat-spinner diameter="40"></mat-spinner><p>Buscando pedidos cercanos…</p></div>
      } @else if (tiendas().length === 0) {
        <div class="ud-state-card">
          <mat-icon>near_me</mat-icon>
          <h2>No hay entregas disponibles ahora</h2>
          <p>En cuanto una tienda prepare o despache un pedido aparecerá aquí automáticamente.</p>
        </div>
      } @else {
        @for (t of tiendas(); track t.tiendaId) {
          <section class="ud-card store-group">
            <div class="store-head">
              <div>
                <h2><mat-icon>storefront</mat-icon> {{ t.tiendaNombre }}</h2>
                <p>{{ t.tiendaDireccion }} · Tel. {{ t.tiendaTelefono }}</p>
              </div>
              <span class="dist-badge">{{ t.distanciaCentroKm }} km de FES Aragón</span>
            </div>

            <div class="ud-grid-2">
              @for (p of t.pedidos; track p.id) {
                <article class="order-offer">
                  <div class="offer-top">
                    <div>
                      <strong>Pedido #{{ p.id }}</strong>
                      <small>{{ p.fechaCreacion | date:'HH:mm' }} · {{ p.totalArticulos }} artículo(s)</small>
                    </div>
                    <app-estado-pedido-chip [estado]="p.estatus" />
                  </div>

                  <p class="dest"><mat-icon>flag</mat-icon> <strong>Entregar en:</strong> {{ p.direccionEntrega }}</p>
                  <p class="route-meta">
                    <span>Recorrido tienda → cliente: <strong>{{ p.distanciaRutaKm }} km</strong></span>
                    <span>Total pedido: {{ p.totalPedido | currency:'MXN':'symbol-narrow':'1.2-2' }} ({{ p.metodoPago }})</span>
                  </p>

                  <div class="offer-bottom">
                    <div class="earning">
                      <small>Tu ganancia (envío + propina)</small>
                      <strong>{{ p.gananciaEstimada | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong>
                    </div>
                    <button
                      mat-flat-button
                      type="button"
                      [disabled]="tomandoId() === p.id"
                      (click)="tomar(p.id)"
                    >
                      <mat-icon>two_wheeler</mat-icon>
                      {{ tomandoId() === p.id ? 'Asignando…' : 'Tomar pedido' }}
                    </button>
                  </div>
                </article>
              }
            </div>
          </section>
        }
      }
    </section>
  `,
  styles: `
    .store-group { display: flex; flex-direction: column; gap: 16px; }
    .store-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding-bottom: 12px; border-bottom: 1px solid #e2e8f0; flex-wrap: wrap; }
    .store-head h2 { margin: 0 0 4px; font-size: 1.15rem; display: flex; align-items: center; gap: 6px; }
    .store-head h2 mat-icon { color: #0866c7; }
    .store-head p { margin: 0; color: #64748b; font-size: 0.88rem; }
    .dist-badge { padding: 4px 10px; border-radius: 999px; background: #eaf2ff; color: #0866c7; font-size: 0.78rem; font-weight: 700; }
    .order-offer { border: 1px solid #dce2eb; border-radius: 14px; padding: 14px; background: #f8fafc; display: flex; flex-direction: column; gap: 10px; }
    .offer-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
    .offer-top strong { display: block; }
    .offer-top small { color: #64748b; }
    .dest { margin: 0; font-size: 0.88rem; display: flex; align-items: flex-start; gap: 6px; color: #1e293b; }
    .dest mat-icon { width: 17px; height: 17px; font-size: 17px; color: #dc2626; flex: 0 0 auto; }
    .route-meta { margin: 0; display: flex; flex-wrap: wrap; gap: 12px; font-size: 0.82rem; color: #475569; }
    .offer-bottom { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding-top: 8px; border-top: 1px solid #e2e8f0; margin-top: auto; }
    .earning small { display: block; font-size: 0.74rem; color: #64748b; }
    .earning strong { font-size: 1.18rem; color: #15803d; }
  `,
})
export class EntregasDisponiblesComponent implements OnInit {
  private readonly api = inject(RepartoApiService);
  private readonly realtime = inject(PedidoRealtimeService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  readonly tiendas = signal<TiendaConPedidosReparto[]>([]);
  readonly cargando = signal(true);
  readonly tomandoId = signal<number | null>(null);

  ngOnInit(): void {
    this.cargar();
    this.realtime
      .escucharCanal('/topic/reparto')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.api.listarDisponibles().subscribe((res) => this.tiendas.set(res));
      });
  }

  cargar(): void {
    this.cargando.set(true);
    this.api
      .listarDisponibles()
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe((res) => this.tiendas.set(res));
  }

  tomar(pedidoId: number): void {
    this.tomandoId.set(pedidoId);
    this.api
      .tomarPedido(pedidoId)
      .pipe(finalize(() => this.tomandoId.set(null)))
      .subscribe((asignado) => {
        this.snackBar.open(
          `Pedido #${asignado.id} asignado. Revisa la ubicación en Mis entregas.`,
          'Ver ruta',
          { duration: 3500 },
        );
        void this.router.navigate(['/entregas/mias']);
      });
  }
}
