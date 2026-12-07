import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';

import { TokenStorageService } from '../../../../core/auth/token-storage.service';
import { MaterialModule } from '../../../../shared/material/material.module';
import { TiendaAdminApiService } from '../../services/tienda-admin-api.service';

interface FilaDia {
  diaSemana: number;
  etiqueta: string;
  abierto: boolean;
  horaApertura: string;
  horaCierre: string;
}

const DIAS_BASE = [
  { diaSemana: 1, etiqueta: 'Lunes' },
  { diaSemana: 2, etiqueta: 'Martes' },
  { diaSemana: 3, etiqueta: 'Miércoles' },
  { diaSemana: 4, etiqueta: 'Jueves' },
  { diaSemana: 5, etiqueta: 'Viernes' },
  { diaSemana: 6, etiqueta: 'Sábado' },
  { diaSemana: 7, etiqueta: 'Domingo' },
];

@Component({
  selector: 'app-horarios-gestion',
  imports: [MaterialModule, FormsModule],
  template: `
    <section class="ud-page">
      <header class="ud-header">
        <div>
          <span class="ud-eyebrow">Disponibilidad semanal</span>
          <h1>Horarios de atención</h1>
          <p>Tu tienda aparecerá abierta automáticamente a los clientes durante estos horarios.</p>
        </div>
        <button mat-flat-button type="button" [disabled]="guardando()" (click)="guardar()">
          <mat-icon>save</mat-icon> {{ guardando() ? 'Guardando…' : 'Guardar horarios' }}
        </button>
      </header>

      @if (cargando()) {
        <div class="ud-state-card"><mat-spinner diameter="40"></mat-spinner><p>Cargando horarios…</p></div>
      } @else {
        <div class="ud-card rows-box">
          @for (fila of dias(); track fila.diaSemana) {
            <div class="day-row">
              <mat-checkbox [(ngModel)]="fila.abierto">{{ fila.etiqueta }}</mat-checkbox>
              @if (fila.abierto) {
                <div class="hours-inputs">
                  <mat-form-field appearance="outline" subscriptSizing="dynamic">
                    <mat-label>Apertura</mat-label>
                    <input matInput type="time" [(ngModel)]="fila.horaApertura">
                  </mat-form-field>
                  <mat-form-field appearance="outline" subscriptSizing="dynamic">
                    <mat-label>Cierre</mat-label>
                    <input matInput type="time" [(ngModel)]="fila.horaCierre">
                  </mat-form-field>
                </div>
              } @else {
                <span class="closed-label">Cerrado</span>
              }
            </div>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .rows-box { display: flex; flex-direction: column; gap: 12px; }
    .day-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 10px 0; border-bottom: 1px solid #f1f5f9; flex-wrap: wrap; }
    .hours-inputs { display: flex; gap: 12px; flex-wrap: wrap; }
    .closed-label { color: #94a3b8; font-weight: 600; font-size: 0.88rem; }
  `,
})
export class HorariosGestionComponent implements OnInit {
  private readonly api = inject(TiendaAdminApiService);
  private readonly tokenStorage = inject(TokenStorageService);
  private readonly snackBar = inject(MatSnackBar);

  private readonly tiendaId = this.tokenStorage.obtenerSesion()?.tiendaId ?? 0;

  readonly dias = signal<FilaDia[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);

  ngOnInit(): void {
    if (!this.tiendaId) return;
    this.api
      .obtenerHorarios(this.tiendaId)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe((existentes) => {
        const filas = DIAS_BASE.map((base) => {
          const encontrado = existentes.find((h) => h.diaSemana === base.diaSemana);
          return {
            diaSemana: base.diaSemana,
            etiqueta: base.etiqueta,
            abierto: Boolean(encontrado),
            horaApertura: encontrado ? encontrado.horaApertura.slice(0, 5) : '08:00',
            horaCierre: encontrado ? encontrado.horaCierre.slice(0, 5) : '18:00',
          };
        });
        this.dias.set(filas);
      });
  }

  guardar(): void {
    const activos = this.dias()
      .filter((d) => d.abierto)
      .map((d) => ({
        diaSemana: d.diaSemana,
        horaApertura: d.horaApertura,
        horaCierre: d.horaCierre,
      }));

    if (activos.length === 0) {
      this.snackBar.open('Activa al menos un día de atención', 'Cerrar', { duration: 3000 });
      return;
    }

    this.guardando.set(true);
    this.api
      .reemplazarHorarios(this.tiendaId, activos)
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe(() => {
        this.snackBar.open('Horarios actualizados correctamente', 'Cerrar', { duration: 2800 });
      });
  }
}
