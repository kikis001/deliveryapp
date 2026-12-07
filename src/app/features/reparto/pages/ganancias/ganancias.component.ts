import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { finalize } from 'rxjs';

import { MaterialModule } from '../../../../shared/material/material.module';
import {
  RepartoApiService,
  ResumenGananciasRepartidor,
} from '../../services/reparto-api.service';

@Component({
  selector: 'app-ganancias',
  imports: [MaterialModule, CurrencyPipe, DatePipe],
  template: `
    <section class="ud-page">
      <header class="ud-header">
        <div>
          <span class="ud-eyebrow">Ingresos acumulados</span>
          <h1>Mis ganancias</h1>
          <p>Resumen de tarifas de envío y propinas obtenidas en tus entregas completadas.</p>
        </div>
      </header>

      @if (cargando()) {
        <div class="ud-state-card"><mat-spinner diameter="40"></mat-spinner><p>Calculando ganancias…</p></div>
      } @else {
        @if (resumen(); as r) {
          <div class="ud-kpi-grid">
            <div class="ud-kpi"><small>Entregas completadas</small><strong>{{ r.entregasCompletadas }}</strong></div>
            <div class="ud-kpi"><small>Tarifas de envío</small><strong>{{ r.totalEnvios | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong></div>
            <div class="ud-kpi"><small>Propinas</small><strong>{{ r.totalPropinas | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong></div>
            <div class="ud-kpi"><small>Ganancia total</small><strong>{{ r.gananciaTotal | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong></div>
          </div>

          @if (r.entregas.length === 0) {
            <div class="ud-state-card">
              <mat-icon>payments</mat-icon>
              <h2>Aún no registras entregas finalizadas</h2>
              <p>Tus ingresos aparecerán aquí en cuanto completes tu primera entrega.</p>
            </div>
          } @else {
            <div class="ud-card">
              <h3>Desglose por entrega</h3>
              @for (item of r.entregas; track item.pedidoId) {
                <div class="earn-row">
                  <div>
                    <strong>Pedido #{{ item.pedidoId }} · {{ item.tiendaNombre }}</strong>
                    <small>{{ item.direccionEntrega }} · {{ item.fechaEntrega | date:'dd/MM/yyyy HH:mm' }}</small>
                  </div>
                  <div class="amounts">
                    <small>Envío {{ item.costoEnvio | currency:'MXN':'symbol-narrow':'1.2-2' }} + Propina {{ item.propina | currency:'MXN':'symbol-narrow':'1.2-2' }}</small>
                    <strong>{{ item.ganancia | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong>
                  </div>
                </div>
              }
            </div>
          }
        }
      }
    </section>
  `,
  styles: `
    h3 { margin: 0 0 12px; }
    .earn-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid #f1f5f9; flex-wrap: wrap; }
    .earn-row strong { display: block; }
    .earn-row small { color: #64748b; }
    .amounts { text-align: right; }
    .amounts strong { color: #15803d; font-size: 1.06rem; }
  `,
})
export class GananciasComponent implements OnInit {
  private readonly api = inject(RepartoApiService);

  readonly resumen = signal<ResumenGananciasRepartidor | null>(null);
  readonly cargando = signal(true);

  ngOnInit(): void {
    this.api
      .obtenerGanancias()
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe((res) => this.resumen.set(res));
  }
}
