import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';

import { TokenStorageService } from '../../../../core/auth/token-storage.service';
import { MaterialModule } from '../../../../shared/material/material.module';
import {
  ReporteTiendaResumen,
  TiendaAdminApiService,
} from '../../services/tienda-admin-api.service';

@Component({
  selector: 'app-reportes-tienda',
  imports: [MaterialModule, FormsModule, CurrencyPipe, DatePipe, DecimalPipe],
  template: `
    <section class="ud-page">
      <header class="ud-header">
        <div>
          <span class="ud-eyebrow">Analítica y exportación</span>
          <h1>Reportes de la tienda</h1>
          <p>Consulta el desempeño operativo y descarga tu resumen en PDF, Word o Excel.</p>
        </div>
        <div class="export-btns">
          <button mat-flat-button type="button" [disabled]="descargando()" (click)="exportar('pdf')">
            <mat-icon>picture_as_pdf</mat-icon> PDF
          </button>
          <button mat-stroked-button type="button" [disabled]="descargando()" (click)="exportar('docx')">
            <mat-icon>description</mat-icon> Word (.docx)
          </button>
          <button mat-stroked-button type="button" [disabled]="descargando()" (click)="exportar('xlsx')">
            <mat-icon>table_view</mat-icon> Excel (.xlsx)
          </button>
        </div>
      </header>

      <div class="ud-card range-bar">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Desde</mat-label>
          <input matInput type="date" [(ngModel)]="desde">
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Hasta</mat-label>
          <input matInput type="date" [(ngModel)]="hasta">
        </mat-form-field>
        <button mat-flat-button type="button" (click)="cargarResumen()">
          <mat-icon>filter_alt</mat-icon> Consultar periodo
        </button>
      </div>

      @if (cargando()) {
        <div class="ud-state-card"><mat-spinner diameter="40"></mat-spinner><p>Calculando indicadores…</p></div>
      } @else {
        @if (reporte(); as r) {
        <div class="ud-kpi-grid">
          <div class="ud-kpi"><small>Pedidos totales</small><strong>{{ r.totalPedidos }}</strong></div>
          <div class="ud-kpi"><small>Entregados</small><strong>{{ r.pedidosEntregados }}</strong></div>
          <div class="ud-kpi"><small>Ventas productos</small><strong>{{ r.ventasProductos | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong></div>
          <div class="ud-kpi"><small>Facturación total</small><strong>{{ r.facturacionEntregada | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong></div>
          <div class="ud-kpi"><small>Ticket promedio</small><strong>{{ r.ticketPromedio | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong></div>
          <div class="ud-kpi"><small>Prep. / Entrega prom.</small><strong>{{ r.minutosPromedioPreparacion | number:'1.0-1' }} / {{ r.minutosPromedioEntregaTotal | number:'1.0-1' }} min</strong></div>
        </div>

        <div class="ud-grid-2">
          <div class="ud-card">
            <h3>Productos más vendidos</h3>
            @if (r.topProductos.length === 0) {
              <p class="empty">Sin ventas entregadas en este periodo.</p>
            } @else {
              @for (p of r.topProductos; track p.productoId) {
                <div class="table-row">
                  <span>{{ p.nombreProducto }} <small>({{ p.unidadesVendidas }} uds.)</small></span>
                  <strong>{{ p.ingresoGenerado | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong>
                </div>
              }
            }
          </div>

          <div class="ud-card">
            <h3>Desempeño por repartidor</h3>
            @if (r.desempenoRepartidores.length === 0) {
              <p class="empty">Sin entregas completadas en este periodo.</p>
            } @else {
              @for (rep of r.desempenoRepartidores; track rep.repartidorNombre) {
                <div class="table-row">
                  <span>{{ rep.repartidorNombre }} <small>({{ rep.entregasCompletadas }} entregas)</small></span>
                  <strong>{{ rep.montoEntregado | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong>
                </div>
              }
            }
          </div>
        </div>

        <div class="ud-card">
          <h3>Ventas entregadas por día</h3>
          @if (r.ventasPorDia.length === 0) {
            <p class="empty">No se registraron pedidos entregados en el rango seleccionado.</p>
          } @else {
            @for (d of r.ventasPorDia; track d.fecha) {
              <div class="table-row">
                <span>{{ d.fecha | date:'dd/MM/yyyy' }} · {{ d.pedidosEntregados }} pedido(s)</span>
                <strong>{{ d.totalFacturado | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong>
              </div>
            }
          }
        </div>
        }
      }
    </section>
  `,
  styles: `
    .export-btns { display: flex; gap: 10px; flex-wrap: wrap; }
    .range-bar { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
    h3 { margin: 0 0 12px; font-size: 1.04rem; }
    .table-row { display: flex; justify-content: space-between; gap: 10px; padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-size: 0.9rem; }
    .table-row small { color: #64748b; }
    .empty { color: #64748b; margin: 4px 0; font-size: 0.9rem; }
  `,
})
export class ReportesTiendaComponent implements OnInit {
  private readonly api = inject(TiendaAdminApiService);
  private readonly tokenStorage = inject(TokenStorageService);
  private readonly snackBar = inject(MatSnackBar);

  private readonly tiendaId = this.tokenStorage.obtenerSesion()?.tiendaId ?? 0;

  readonly reporte = signal<ReporteTiendaResumen | null>(null);
  readonly cargando = signal(true);
  readonly descargando = signal(false);

  desde = this.formatearFechaOffset(-30);
  hasta = this.formatearFechaOffset(0);

  ngOnInit(): void {
    this.cargarResumen();
  }

  cargarResumen(): void {
    if (!this.tiendaId) return;
    this.cargando.set(true);
    this.api
      .obtenerResumenReporte(this.tiendaId, this.desde, this.hasta)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe((res) => this.reporte.set(res));
  }

  exportar(formato: 'pdf' | 'xlsx' | 'docx'): void {
    if (!this.tiendaId) return;
    this.descargando.set(true);
    this.api
      .descargarReporte(this.tiendaId, formato, this.desde, this.hasta)
      .pipe(finalize(() => this.descargando.set(false)))
      .subscribe((res) => {
        this.api.guardarBlobComoArchivo(
          res,
          `reporte-tienda-${this.tiendaId}.${formato}`,
        );
        this.snackBar.open(`Reporte ${formato.toUpperCase()} descargado`, 'Cerrar', {
          duration: 2800,
        });
      });
  }

  private formatearFechaOffset(dias: number): string {
    const f = new Date();
    f.setDate(f.getDate() + dias);
    return f.toISOString().slice(0, 10);
  }
}
