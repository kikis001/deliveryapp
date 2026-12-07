import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { TokenStorageService } from '../../../../core/auth/token-storage.service';
import { PedidoRealtimeService } from '../../../../core/realtime/pedido-realtime.service';
import { MaterialModule } from '../../../../shared/material/material.module';
import {
  EstadoPedido,
  ETIQUETAS_ESTADO_PEDIDO,
  ETIQUETAS_METODO_PAGO,
  PedidoResumen,
} from '../../../../shared/models/pedido.models';
import { EstadoPedidoChipComponent } from '../../../../shared/ui/estado-pedido-chip/estado-pedido-chip.component';
import { PedidosApiService } from '../../services/pedidos-api.service';

@Component({
  selector: 'app-pedidos-lista',
  imports: [
    MaterialModule,
    RouterLink,
    CurrencyPipe,
    DatePipe,
    EstadoPedidoChipComponent,
  ],
  template: `
    <section class="ud-page">
      <header class="ud-header">
        <div>
          <span class="ud-eyebrow">{{ esPersonalTienda ? 'Operación en vivo' : 'Historial y seguimiento' }}</span>
          <h1>{{ esPersonalTienda ? 'Tablero de pedidos' : 'Mis pedidos' }}</h1>
          <p>
            {{
              esPersonalTienda
                ? 'Actualiza el estado de preparación y despacho de los pedidos entrantes.'
                : 'Consulta el avance paso a paso de tus pedidos actuales y anteriores.'
            }}
          </p>
        </div>
        <button mat-stroked-button type="button" (click)="recargar()">
          <mat-icon>refresh</mat-icon> Actualizar
        </button>
      </header>

      @if (esPersonalTienda) {
        <div class="filter-bar">
          @for (f of filtrosTienda; track f.etiqueta) {
            <button
              mat-stroked-button
              type="button"
              [class.activo]="filtroEstado() === f.valor"
              (click)="aplicarFiltroTienda(f.valor)"
            >
              {{ f.etiqueta }}
            </button>
          }
        </div>
      }

      @if (cargando()) {
        <div class="ud-state-card"><mat-spinner diameter="40"></mat-spinner><p>Cargando pedidos…</p></div>
      } @else if (pedidos().length === 0) {
        <div class="ud-state-card">
          <mat-icon>receipt_long</mat-icon>
          <h2>No hay pedidos para mostrar</h2>
          <p>{{ esPersonalTienda ? 'No hay pedidos en este estado.' : 'Todavía no has realizado pedidos.' }}</p>
          @if (!esPersonalTienda) {
            <a mat-flat-button routerLink="/tiendas">Explorar tiendas abiertas</a>
          }
        </div>
      } @else {
        <div class="orders-list">
          @for (p of pedidos(); track p.id) {
            <article class="ud-card order-card">
              <div class="order-top">
                <div>
                  <span class="order-id">Pedido #{{ p.id }}</span>
                  <h3>{{ esPersonalTienda ? p.clienteNombre : p.tiendaNombre }}</h3>
                  <small>{{ p.fechaCreacion | date:'dd/MM/yyyy HH:mm' }} · {{ etiquetaPago(p.metodoPago) }}</small>
                </div>
                <app-estado-pedido-chip [estado]="p.estatus" />
              </div>

              <div class="order-meta">
                <span><mat-icon>place</mat-icon> {{ p.direccionEntrega }}</span>
                <span><mat-icon>shopping_bag</mat-icon> {{ p.totalArticulos }} artículo(s) · <strong>{{ p.total | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong></span>
                @if (p.repartidorNombre) {
                  <span><mat-icon>delivery_dining</mat-icon> Repartidor: <strong>{{ p.repartidorNombre }}</strong></span>
                }
              </div>

              <div class="order-actions">
                <a mat-stroked-button [routerLink]="['/pedidos', p.id]">
                  <mat-icon>timeline</mat-icon> Ver rastreo y detalle
                </a>

                @if (esPersonalTienda) {
                  @for (sig of p.siguientesEstados; track sig) {
                    <button
                      mat-flat-button
                      type="button"
                      [color]="sig === 'CANCELADO' ? 'warn' : 'primary'"
                      (click)="transicionar(p.id, sig)"
                    >
                      {{ textoBotonTransicion(sig) }}
                    </button>
                  }
                }
              </div>
            </article>
          }
        </div>

        @if (!esPersonalTienda && totalElementos() > tamanoPagina()) {
          <mat-paginator
            [length]="totalElementos()"
            [pageIndex]="paginaActual()"
            [pageSize]="tamanoPagina()"
            [pageSizeOptions]="[10, 15, 25]"
            (page)="cambiarPagina($event)"
          />
        }
      }
    </section>
  `,
  styles: `
    .filter-bar { display: flex; gap: 8px; flex-wrap: wrap; }
    .filter-bar button.activo { background: #eaf2ff; border-color: #0866c7; color: #0866c7; font-weight: 700; }
    .orders-list { display: flex; flex-direction: column; gap: 14px; }
    .order-card { display: flex; flex-direction: column; gap: 12px; }
    .order-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
    .order-id { font-size: 0.76rem; font-weight: 800; color: #0866c7; text-transform: uppercase; }
    .order-top h3 { margin: 2px 0; font-size: 1.08rem; }
    .order-top small { color: #64748b; }
    .order-meta { display: flex; flex-wrap: wrap; gap: 16px; font-size: 0.86rem; color: #334155; }
    .order-meta span { display: inline-flex; align-items: center; gap: 5px; }
    .order-meta mat-icon { width: 17px; height: 17px; font-size: 17px; color: #0866c7; }
    .order-actions { display: flex; gap: 10px; flex-wrap: wrap; padding-top: 6px; border-top: 1px solid #f1f5f9; }
  `,
})
export class PedidosListaComponent implements OnInit {
  private readonly tokenStorage = inject(TokenStorageService);
  private readonly pedidosApi = inject(PedidosApiService);
  private readonly realtime = inject(PedidoRealtimeService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  readonly sesion = this.tokenStorage.obtenerSesion();
  readonly esPersonalTienda =
    this.sesion?.rol === 'ADMIN_TIENDA' || this.sesion?.rol === 'EMPLEADO';

  readonly pedidos = signal<PedidoResumen[]>([]);
  readonly cargando = signal(true);
  readonly filtroEstado = signal<EstadoPedido | null>(null);

  readonly paginaActual = signal(0);
  readonly tamanoPagina = signal(15);
  readonly totalElementos = signal(0);

  readonly filtrosTienda: { etiqueta: string; valor: EstadoPedido | null }[] = [
    { etiqueta: 'Todos', valor: null },
    { etiqueta: 'Recibido', valor: 'RECIBIDO' },
    { etiqueta: 'Preparando', valor: 'PREPARANDO' },
    { etiqueta: 'Enviar con repartidor', valor: 'LISTO_PARA_RECOGER' },
    { etiqueta: 'En camino', valor: 'EN_CAMINO' },
    { etiqueta: 'Entregado', valor: 'ENTREGADO' },
    { etiqueta: 'Cancelado', valor: 'CANCELADO' },
  ];

  ngOnInit(): void {
    this.recargar();
    const canal = this.esPersonalTienda && this.sesion?.tiendaId
      ? `/topic/tiendas/${this.sesion.tiendaId}`
      : `/topic/clientes/${this.sesion?.id}`;

    this.realtime
      .escucharCanal(canal)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.recargarSilencioso());
  }

  recargar(): void {
    this.cargando.set(true);
    this.ejecutarCarga(() => this.cargando.set(false));
  }

  aplicarFiltroTienda(valor: EstadoPedido | null): void {
    this.filtroEstado.set(valor);
    this.recargar();
  }

  cambiarPagina(ev: PageEvent): void {
    this.paginaActual.set(ev.pageIndex);
    this.tamanoPagina.set(ev.pageSize);
    this.recargar();
  }

  transicionar(pedidoId: number, destino: EstadoPedido): void {
    this.pedidosApi
      .cambiarEstado(pedidoId, { nuevoEstado: destino })
      .subscribe(() => {
        this.snackBar.open(
          `Pedido #${pedidoId} actualizado a ${ETIQUETAS_ESTADO_PEDIDO[destino]}`,
          'Cerrar',
          { duration: 2800 },
        );
        this.recargarSilencioso();
      });
  }

  textoBotonTransicion(est: EstadoPedido): string {
    switch (est) {
      case 'PREPARANDO':
        return 'Pasar a Preparando';
      case 'LISTO_PARA_RECOGER':
        return 'Enviar con repartidor';
      case 'CANCELADO':
        return 'Cancelar pedido';
      default:
        return ETIQUETAS_ESTADO_PEDIDO[est];
    }
  }

  etiquetaPago(m: keyof typeof ETIQUETAS_METODO_PAGO): string {
    return ETIQUETAS_METODO_PAGO[m] ?? m;
  }

  private recargarSilencioso(): void {
    this.ejecutarCarga();
  }

  private ejecutarCarga(alTerminar?: () => void): void {
    if (this.esPersonalTienda && this.sesion?.tiendaId) {
      this.pedidosApi
        .listarPorTienda(this.sesion.tiendaId, this.filtroEstado())
        .pipe(finalize(() => alTerminar?.()))
        .subscribe((res) => this.pedidos.set(res));
      return;
    }

    this.pedidosApi
      .listarMios(this.paginaActual(), this.tamanoPagina())
      .pipe(finalize(() => alTerminar?.()))
      .subscribe((pag) => {
        this.pedidos.set(pag.content);
        this.totalElementos.set(pag.totalElements);
      });
  }
}
