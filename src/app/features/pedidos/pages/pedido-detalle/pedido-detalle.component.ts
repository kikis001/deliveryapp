import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { TokenStorageService } from '../../../../core/auth/token-storage.service';
import { PedidoRealtimeService } from '../../../../core/realtime/pedido-realtime.service';
import { MaterialModule } from '../../../../shared/material/material.module';
import {
  EstadoPedido,
  ETIQUETAS_ESTADO_PEDIDO,
  ETIQUETAS_METODO_PAGO,
  PedidoDetalle,
} from '../../../../shared/models/pedido.models';
import { EstadoPedidoChipComponent } from '../../../../shared/ui/estado-pedido-chip/estado-pedido-chip.component';
import { MapaRutaComponent } from '../../../../shared/ui/mapa-ruta/mapa-ruta.component';
import { PedidoStepperComponent } from '../../../../shared/ui/pedido-stepper/pedido-stepper.component';
import { PedidosApiService } from '../../services/pedidos-api.service';

@Component({
  selector: 'app-pedido-detalle',
  imports: [
    MaterialModule,
    RouterLink,
    CurrencyPipe,
    DatePipe,
    EstadoPedidoChipComponent,
    PedidoStepperComponent,
    MapaRutaComponent,
  ],
  template: `
    <section class="ud-page">
      <div>
        <a mat-button routerLink="/pedidos"><mat-icon>arrow_back</mat-icon> Volver a pedidos</a>
      </div>

      @if (cargando()) {
        <div class="ud-state-card"><mat-spinner diameter="42"></mat-spinner><p>Cargando seguimiento del pedido…</p></div>
      } @else {
        @if (pedido(); as p) {
        <header class="ud-header">
          <div>
            <span class="ud-eyebrow">Seguimiento en tiempo real</span>
            <h1>Pedido #{{ p.id }} · {{ p.tiendaNombre }}</h1>
            <p>Creado el {{ p.fechaCreacion | date:'dd/MM/yyyy HH:mm:ss' }} · {{ etiquetaPago(p.metodoPago) }}</p>
          </div>
          <app-estado-pedido-chip [estado]="p.estatus" />
        </header>

        @if (p.pinEntrega && p.estatus !== 'ENTREGADO' && p.estatus !== 'CANCELADO') {
          <div class="pin-banner">
            <mat-icon>pin</mat-icon>
            <div>
              <strong>PIN de entrega: {{ p.pinEntrega }}</strong>
              <p>Comparte este código únicamente con el repartidor cuando recibas tus productos.</p>
            </div>
          </div>
        }

        <div class="ud-grid-2">
          <div class="ud-card">
            <h3>Progreso del pedido</h3>
            <app-pedido-stepper [estatus]="p.estatus" [eventos]="p.eventos" />

            @if (p.siguientesEstados.length > 0) {
              <div class="action-bar">
                @for (sig of p.siguientesEstados; track sig) {
                  @if (sig === 'CANCELADO' && sesion?.rol === 'CLIENTE') {
                    <button mat-stroked-button color="warn" type="button" (click)="cancelarCliente(p.id)">
                      <mat-icon>cancel</mat-icon> Cancelar pedido
                    </button>
                  } @else if (sesion?.rol !== 'REPARTIDOR') {
                    <button
                      mat-flat-button
                      type="button"
                      [color]="sig === 'CANCELADO' ? 'warn' : 'primary'"
                      (click)="cambiarEstado(p.id, sig)"
                    >
                      {{ etiquetaAccion(sig) }}
                    </button>
                  }
                }
              </div>
            }
          </div>

          <div class="col-side">
            <app-mapa-ruta
              [origenLat]="p.tiendaLatitud"
              [origenLng]="p.tiendaLongitud"
              [origenNombre]="p.tiendaNombre"
              [destinoLat]="p.latitudEntrega"
              [destinoLng]="p.longitudEntrega"
              [destinoEtiqueta]="p.direccionEntrega"
              altura="250px"
            />

            <div class="ud-card">
              <h3>Participantes y contacto</h3>
              <p class="info-line"><mat-icon>storefront</mat-icon> <strong>Tienda:</strong> {{ p.tiendaNombre }} ({{ p.tiendaTelefono }}) — {{ p.tiendaDireccion }}</p>
              <p class="info-line"><mat-icon>person</mat-icon> <strong>Cliente:</strong> {{ p.clienteNombre }} ({{ p.clienteTelefono }})</p>
              <p class="info-line"><mat-icon>place</mat-icon> <strong>Entrega:</strong> {{ p.direccionEntrega }}</p>
              @if (p.repartidorNombre) {
                <p class="info-line"><mat-icon>delivery_dining</mat-icon> <strong>Repartidor:</strong> {{ p.repartidorNombre }} ({{ p.repartidorTelefono }})</p>
              } @else {
                <p class="info-line muted"><mat-icon>hourglass_top</mat-icon> En espera de asignación de repartidor</p>
              }
              @if (p.notasEntrega) {
                <p class="info-line"><mat-icon>notes</mat-icon> <strong>Notas:</strong> {{ p.notasEntrega }}</p>
              }
            </div>

            <div class="ud-card">
              <h3>Detalle de productos</h3>
              @for (d of p.detalles; track d.id) {
                <div class="item-row">
                  <span>{{ d.cantidad }}x {{ d.nombreProducto }}</span>
                  <strong>{{ d.importe | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong>
                </div>
              }
              <mat-divider></mat-divider>
              <div class="item-row sub"><span>Subtotal</span><span>{{ p.subtotal | currency:'MXN':'symbol-narrow':'1.2-2' }}</span></div>
              <div class="item-row sub"><span>Envío</span><span>{{ p.costoEnvio | currency:'MXN':'symbol-narrow':'1.2-2' }}</span></div>
              <div class="item-row sub"><span>Propina</span><span>{{ p.propina | currency:'MXN':'symbol-narrow':'1.2-2' }}</span></div>
              <div class="item-row tot"><span>Total</span><strong>{{ p.total | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong></div>
            </div>
          </div>
        </div>
        }
      }
    </section>
  `,
  styles: `
    h3 { margin: 0 0 12px; font-size: 1.05rem; }
    .col-side { display: flex; flex-direction: column; gap: 18px; }
    .pin-banner { display: flex; align-items: center; gap: 14px; padding: 14px 20px; border-radius: 16px; background: #eff6ff; border: 1px solid #93c5fd; color: #1e3a8a; }
    .pin-banner mat-icon { width: 32px; height: 32px; font-size: 32px; color: #0866c7; }
    .pin-banner strong { font-size: 1.15rem; letter-spacing: 0.04em; display: block; }
    .pin-banner p { margin: 2px 0 0; font-size: 0.85rem; }
    .action-bar { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 16px; padding-top: 14px; border-top: 1px solid #e2e8f0; }
    .info-line { display: flex; align-items: flex-start; gap: 8px; margin: 8px 0; font-size: 0.88rem; color: #334155; }
    .info-line mat-icon { width: 18px; height: 18px; font-size: 18px; color: #0866c7; flex: 0 0 auto; }
    .info-line.muted { color: #64748b; }
    .item-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 0.9rem; }
    .item-row.sub { color: #64748b; font-size: 0.85rem; }
    .item-row.tot { font-size: 1.12rem; color: #0f172a; padding-top: 8px; }
  `,
})
export class PedidoDetalleComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly pedidosApi = inject(PedidosApiService);
  private readonly realtime = inject(PedidoRealtimeService);
  private readonly tokenStorage = inject(TokenStorageService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  readonly sesion = this.tokenStorage.obtenerSesion();
  readonly pedido = signal<PedidoDetalle | null>(null);
  readonly cargando = signal(true);

  private pedidoId = 0;

  ngOnInit(): void {
    this.pedidoId = Number(this.route.snapshot.paramMap.get('pedidoId'));
    this.cargar();

    this.realtime
      .escucharCanal(`/topic/pedidos/${this.pedidoId}`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.refrescar());
  }

  cargar(): void {
    this.cargando.set(true);
    this.pedidosApi
      .obtenerDetalle(this.pedidoId)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe((res) => this.pedido.set(res));
  }

  refrescar(): void {
    this.pedidosApi.obtenerDetalle(this.pedidoId).subscribe((res) => this.pedido.set(res));
  }

  cambiarEstado(id: number, sig: EstadoPedido): void {
    this.pedidosApi.cambiarEstado(id, { nuevoEstado: sig }).subscribe((res) => {
      this.pedido.set(res);
      this.snackBar.open(`Estado actualizado a ${ETIQUETAS_ESTADO_PEDIDO[sig]}`, 'Cerrar', {
        duration: 2600,
      });
    });
  }

  cancelarCliente(id: number): void {
    if (!window.confirm('¿Seguro que deseas cancelar este pedido?')) return;
    this.pedidosApi.cancelar(id, 'Cancelado desde el seguimiento').subscribe((res) => {
      this.pedido.set(res);
      this.snackBar.open('Pedido cancelado', 'Cerrar', { duration: 2600 });
    });
  }

  etiquetaAccion(est: EstadoPedido): string {
    if (est === 'PREPARANDO') return 'Iniciar preparación';
    if (est === 'LISTO_PARA_RECOGER') return 'Enviar con repartidor';
    if (est === 'CANCELADO') return 'Cancelar pedido';
    return ETIQUETAS_ESTADO_PEDIDO[est];
  }

  etiquetaPago(m: keyof typeof ETIQUETAS_METODO_PAGO): string {
    return ETIQUETAS_METODO_PAGO[m] ?? m;
  }
}
