import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { MaterialModule } from '../../../../shared/material/material.module';
import { CuentaApiService, ResumenSaldo } from '../../services/cuenta-api.service';

@Component({
  selector: 'app-pagos',
  imports: [MaterialModule, ReactiveFormsModule, CurrencyPipe, DatePipe, RouterLink],
  template: `
    <section class="ud-page">
      <header class="ud-header">
        <div>
          <span class="ud-eyebrow">Mi cuenta</span>
          <h1>Pagos y saldo</h1>
          <p>Consulta cargos por pedidos a cuenta y registra tus abonos.</p>
        </div>
      </header>

      @if (cargando()) {
        <div class="ud-state-card"><mat-spinner diameter="40"></mat-spinner><p>Consultando estado de cuenta…</p></div>
      } @else {
        @if (resumen(); as r) {
          <div class="ud-kpi-grid">
            <div class="ud-kpi"><small>Total cargos</small><strong>{{ r.totalCargos | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong></div>
            <div class="ud-kpi"><small>Total abonos</small><strong>{{ r.totalAbonos | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong></div>
            <div class="ud-kpi"><small>Saldo pendiente</small><strong>{{ r.saldoPendiente | currency:'MXN':'symbol-narrow':'1.2-2' }}</strong></div>
          </div>

          <form class="ud-card abono-form" [formGroup]="form" (ngSubmit)="abonar()">
            <h3>Registrar abono</h3>
            <div class="abono-fields">
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Monto a abonar (MXN)</mat-label>
                <input matInput type="number" min="1" step="10" formControlName="monto">
              </mat-form-field>
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Concepto o referencia</mat-label>
                <input matInput formControlName="descripcion" maxlength="200">
              </mat-form-field>
              <button mat-flat-button type="submit" [disabled]="form.invalid || enviando()">
                <mat-icon>payments</mat-icon> Registrar abono
              </button>
            </div>
          </form>

          @if (r.movimientos.length === 0) {
            <div class="ud-state-card">
              <mat-icon>account_balance_wallet</mat-icon>
              <h2>Sin movimientos registrados</h2>
              <p>Aquí verás los cargos y abonos de tus pedidos a cuenta.</p>
            </div>
          } @else {
            <div class="ud-card">
              <h3>Historial de movimientos</h3>
              @for (m of r.movimientos; track m.id) {
                <div class="mov-row">
                  <div>
                    <strong>{{ m.descripcion || m.tipoMovimiento }}</strong>
                    <small>
                      {{ m.fechaRegistro | date:'dd/MM/yyyy HH:mm' }}
                      @if (m.pedidoId) {
                        · <a [routerLink]="['/pedidos', m.pedidoId]">Pedido #{{ m.pedidoId }}</a>
                      }
                    </small>
                  </div>
                  <span class="monto" [class.abono]="m.tipoMovimiento === 'ABONO'">
                    {{ m.tipoMovimiento === 'ABONO' ? '-' : '+' }}{{ m.monto | currency:'MXN':'symbol-narrow':'1.2-2' }}
                  </span>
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
    .abono-fields { display: grid; grid-template-columns: 200px 1fr auto; gap: 12px; align-items: center; }
    .mov-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid #f1f5f9; }
    .mov-row strong { display: block; }
    .mov-row small { color: #64748b; }
    .monto { font-weight: 700; color: #b91c1c; }
    .monto.abono { color: #15803d; }
    @media (max-width: 720px) { .abono-fields { grid-template-columns: 1fr; } }
  `,
})
export class PagosComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(CuentaApiService);
  private readonly snackBar = inject(MatSnackBar);

  readonly resumen = signal<ResumenSaldo | null>(null);
  readonly cargando = signal(true);
  readonly enviando = signal(false);

  readonly form = this.fb.nonNullable.group({
    monto: [50, [Validators.required, Validators.min(1)]],
    descripcion: ['Abono en efectivo / transferencia'],
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.api
      .obtenerResumenSaldo()
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe((res) => this.resumen.set(res));
  }

  abonar(): void {
    if (this.form.invalid) return;
    const { monto, descripcion } = this.form.getRawValue();
    this.enviando.set(true);
    this.api
      .registrarAbono(Number(monto), descripcion)
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe((res) => {
        this.resumen.set(res);
        this.snackBar.open('Abono registrado correctamente', 'Cerrar', { duration: 2500 });
      });
  }
}
