import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { PedidoRealtimeService } from '../../../../core/realtime/pedido-realtime.service';
import { MaterialModule } from '../../../../shared/material/material.module';
import { PedidoDetalle } from '../../../../shared/models/pedido.models';
import { EstadoPedidoChipComponent } from '../../../../shared/ui/estado-pedido-chip/estado-pedido-chip.component';
import { MapaRutaComponent } from '../../../../shared/ui/mapa-ruta/mapa-ruta.component';
import { PedidosApiService } from '../../../pedidos/services/pedidos-api.service';
import { RepartoApiService } from '../../services/reparto-api.service';

@Component({
  selector: 'app-mis-entregas',
  imports: [
    MaterialModule,
    FormsModule,
    RouterLink,
    CurrencyPipe,
    DatePipe,
    EstadoPedidoChipComponent,
    MapaRutaComponent,
  ],
  template: `
    <section class="ud-page">
      <header class="ud-header">
        <div>
          <span class="ud-eyebrow">Rutas activas e historial</span>
          <h1>Mis entregas</h1>
          <p>Visualiza la ubicación de recolección y destino, avanza el estado y confirma con PIN.</p>
        </div>
        <a mat-stroked-button routerLink="/entregas/disponibles">
          <mat-icon>near_me</mat-icon> Ver disponibles
        </a>
      </header>

      @if (cargando()) {
        <div class="ud-state-card"><mat-spinner diameter="40"></mat-spinner><p>Cargando tus recorridos…</p></div>
      } @else if (entregas().length === 0) {
        <div class="ud-state-card">
          <mat-icon>delivery_dining</mat-icon>
          <h2>No tienes entregas asignadas</h2>
          <p>Toma un pedido en Entregas disponibles para iniciar una ruta.</p>
          <a mat-flat-button routerLink="/entregas/disponibles">Buscar pedidos</a>
        </div>
      } @else {
        @if (activas().length > 0) {
          <div class="section-block">
            <h2>Recorridos activos ({{ activas().length }})</h2>
            @for (p of activas(); track p.id) {
              <article class="ud-card active-card">
                <div class="card-head">
                  <div>
                    <span class="ud-eyebrow">Pedido #{{ p.id }} · Ganancia {{ p.costoEnvio + p.propina | currency:'MXN':'symbol-narrow':'1.2-2' }}</span>
                    <h3>{{ p.tiendaNombre }} → {{ p.clienteNombre }}</h3>
                  </div>
                  <app-estado-pedido-chip [estado]="p.estatus" />
                </div>

                <app-mapa-ruta
                  [origenLat]="p.tiendaLatitud"
                  [origenLng]="p.tiendaLongitud"
                  [origenNombre]="p.tiendaNombre"
                  [destinoLat]="p.latitudEntrega"
                  [destinoLng]="p.longitudEntrega"
                  [destinoEtiqueta]="p.direccionEntrega"
                  altura="260px"
                />

                <div class="ud-grid-2 meta-grid">
                  <div class="info-box">
                    <strong>1. Recoger en tienda</strong>
                    <p>{{ p.tiendaNombre }} — {{ p.tiendaDireccion }}</p>
                    <small>Tel. {{ p.tiendaTelefono }}</small>
                  </div>
                  <div class="info-box">
                    <strong>2. Entregar a cliente</strong>
                    <p>{{ p.clienteNombre }} — {{ p.direccionEntrega }}</p>
                    <small>Tel. {{ p.clienteTelefono }} · Cobro: {{ p.total | currency:'MXN':'symbol-narrow':'1.2-2' }} ({{ p.metodoPago }})</small>
                    @if (p.notasEntrega) { <small class="note">Nota: {{ p.notasEntrega }}</small> }
                  </div>
                </div>

                <div class="delivery-controls">
                  @if (p.estatus === 'PREPARANDO') {
                    <span class="wait-msg">
                      <mat-icon>soup_kitchen</mat-icon>
                      La tienda sigue preparando el pedido. Acércate al local para recogerlo en cuanto esté listo.
                    </span>
                  } @else if (p.estatus === 'LISTO_PARA_RECOGER') {
                    <button mat-flat-button type="button" (click)="iniciarCamino(p.id)">
                      <mat-icon>directions_bike</mat-icon> Confirmar recolección (En camino)
                    </button>
                  } @else if (p.estatus === 'EN_CAMINO') {
                    <div class="pin-confirm">
                      <mat-form-field appearance="outline" subscriptSizing="dynamic">
                        <mat-label>PIN del cliente (4 dígitos)</mat-label>
                        <input matInput maxlength="10" [(ngModel)]="pines[p.id]" placeholder="Ej. 4821">
                      </mat-form-field>
                      <button mat-flat-button type="button" (click)="confirmarEntrega(p.id)">
                        <mat-icon>task_alt</mat-icon> Marcar como entregado
                      </button>
                    </div>
                  }
                </div>
              </article>
            }
          </div>
        }

        @if (historial().length > 0) {
          <div class="ud-card">
            <h3>Historial reciente ({{ historial().length }})</h3>
            @for (h of historial(); track h.id) {
              <div class="hist-row">
                <div>
                  <strong>Pedido #{{ h.id }} · {{ h.tiendaNombre }}</strong>
                  <small>{{ h.direccionEntrega }} · {{ (h.fechaEntrega || h.fechaCreacion) | date:'dd/MM/yyyy HH:mm' }}</small>
                </div>
                <div class="hist-right">
                  <strong>{{ h.costoEnvio + h.propina | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong>
                  <app-estado-pedido-chip [estado]="h.estatus" />
                </div>
              </div>
            }
          </div>
        }
      }
    </section>
  `,
  styles: `
    .section-block { display: flex; flex-direction: column; gap: 16px; }
    .section-block h2 { margin: 0; font-size: 1.2rem; }
    .active-card { display: flex; flex-direction: column; gap: 16px; }
    .card-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
    .card-head h3 { margin: 4px 0 0; font-size: 1.15rem; }
    .info-box { padding: 12px 14px; border-radius: 12px; background: #f8fafc; border: 1px solid #e2e8f0; }
    .info-box p { margin: 4px 0; font-size: 0.88rem; color: #1e293b; }
    .info-box small { display: block; color: #64748b; }
    .info-box small.note { color: #0866c7; font-weight: 600; margin-top: 4px; }
    .delivery-controls { display: flex; justify-content: flex-end; align-items: center; gap: 12px; padding-top: 8px; border-top: 1px solid #f1f5f9; flex-wrap: wrap; }
    .wait-msg { display: inline-flex; align-items: center; gap: 8px; color: #b45309; font-size: 0.88rem; font-weight: 600; }
    .pin-confirm { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
    .hist-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid #f1f5f9; flex-wrap: wrap; }
    .hist-row strong { display: block; }
    .hist-row small { color: #64748b; }
    .hist-right { display: flex; align-items: center; gap: 10px; }
  `,
})
export class MisEntregasComponent implements OnInit {
  private readonly repartoApi = inject(RepartoApiService);
  private readonly pedidosApi = inject(PedidosApiService);
  private readonly realtime = inject(PedidoRealtimeService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  readonly entregas = signal<PedidoDetalle[]>([]);
  readonly cargando = signal(true);
  pines: Record<number, string> = {};

  readonly activas = computed(() =>
    this.entregas().filter(
      (e) => e.estatus !== 'ENTREGADO' && e.estatus !== 'CANCELADO',
    ),
  );

  readonly historial = computed(() =>
    this.entregas().filter(
      (e) => e.estatus === 'ENTREGADO' || e.estatus === 'CANCELADO',
    ),
  );

  ngOnInit(): void {
    this.cargar();
    this.realtime
      .escucharCanal('/topic/reparto')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.refrescar());
  }

  cargar(): void {
    this.cargando.set(true);
    this.repartoApi
      .listarMias()
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe((res) => this.entregas.set(res));
  }

  refrescar(): void {
    this.repartoApi.listarMias().subscribe((res) => this.entregas.set(res));
  }

  iniciarCamino(pedidoId: number): void {
    this.pedidosApi
      .cambiarEstado(pedidoId, {
        nuevoEstado: 'EN_CAMINO',
        comentario: 'Pedido recolectado por el repartidor y en camino al destino',
      })
      .subscribe(() => {
        this.snackBar.open('Ruta en curso: el cliente ya ve que vas en camino', 'Cerrar', {
          duration: 3000,
        });
        this.refrescar();
      });
  }

  confirmarEntrega(pedidoId: number): void {
    const pin = (this.pines[pedidoId] ?? '').trim();
    if (!pin) {
      this.snackBar.open('Solicita el PIN de 4 dígitos al cliente para confirmar', 'Cerrar', {
        duration: 3200,
      });
      return;
    }

    this.pedidosApi
      .cambiarEstado(pedidoId, {
        nuevoEstado: 'ENTREGADO',
        pinEntrega: pin,
        comentario: 'Pedido entregado con confirmación de PIN',
      })
      .subscribe(() => {
        this.snackBar.open('¡Entrega completada! Ganancia acreditada.', 'Cerrar', {
          duration: 3200,
        });
        delete this.pines[pedidoId];
        this.refrescar();
      });
  }
}
