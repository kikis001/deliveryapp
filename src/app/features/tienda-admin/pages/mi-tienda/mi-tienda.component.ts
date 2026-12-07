import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';

import { MaterialModule } from '../../../../shared/material/material.module';
import {
  MapaSelectorComponent,
  SeleccionMapa,
} from '../../../../shared/ui/mapa-selector/mapa-selector.component';
import { TiendaAdminApiService } from '../../services/tienda-admin-api.service';

@Component({
  selector: 'app-mi-tienda',
  imports: [MaterialModule, ReactiveFormsModule, MapaSelectorComponent],
  template: `
    <section class="ud-page">
      <header class="ud-header">
        <div>
          <span class="ud-eyebrow">Configuración del local</span>
          <h1>Mi tienda</h1>
          <p>Actualiza la información pública, disponibilidad y ubicación dentro del radio de 8 km.</p>
        </div>
      </header>

      @if (cargando()) {
        <div class="ud-state-card"><mat-spinner diameter="40"></mat-spinner><p>Cargando datos de la tienda…</p></div>
      } @else {
        <form class="ud-card cfg-form" [formGroup]="form" (ngSubmit)="guardar()">
          <div class="ud-grid-2">
            <mat-form-field appearance="outline">
              <mat-label>Nombre de la tienda</mat-label>
              <input matInput formControlName="nombre" maxlength="150">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Teléfono de contacto (10 dígitos)</mat-label>
              <input matInput formControlName="telefonoContacto" maxlength="14">
            </mat-form-field>
          </div>

          <mat-form-field appearance="outline">
            <mat-label>Dirección completa</mat-label>
            <input matInput formControlName="direccionTexto" maxlength="255">
          </mat-form-field>

          <app-mapa-selector
            [latitud]="latitud()"
            [longitud]="longitud()"
            altura="300px"
            (coordenadasSeleccionadas)="alSeleccionarMapa($event)"
          />

          <mat-checkbox formControlName="activa">
            Tienda habilitada para operar (desmarca para pausar temporalmente toda recepción de pedidos)
          </mat-checkbox>

          <div class="actions">
            <button mat-flat-button type="submit" [disabled]="form.invalid || guardando() || !enZona()">
              <mat-icon>save</mat-icon>
              {{ guardando() ? 'Guardando cambios…' : 'Guardar configuración' }}
            </button>
          </div>
        </form>
      }
    </section>
  `,
  styles: `
    .cfg-form { display: flex; flex-direction: column; gap: 14px; }
    .actions { display: flex; justify-content: flex-end; }
  `,
})
export class MiTiendaComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(TiendaAdminApiService);
  private readonly snackBar = inject(MatSnackBar);

  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly latitud = signal<number | null>(null);
  readonly longitud = signal<number | null>(null);
  readonly enZona = signal(true);

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(150)]],
    telefonoContacto: ['', [Validators.required, Validators.minLength(10)]],
    direccionTexto: ['', [Validators.required, Validators.maxLength(255)]],
    activa: [true],
  });

  ngOnInit(): void {
    this.api
      .obtenerMiTienda()
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe((t) => {
        this.form.reset({
          nombre: t.nombre,
          telefonoContacto: t.telefonoContacto,
          direccionTexto: t.direccionTexto,
          activa: t.activa,
        });
        this.latitud.set(t.latitud);
        this.longitud.set(t.longitud);
      });
  }

  alSeleccionarMapa(sel: SeleccionMapa): void {
    this.latitud.set(sel.latitud);
    this.longitud.set(sel.longitud);
    this.enZona.set(sel.dentroDeZona);
  }

  guardar(): void {
    if (this.form.invalid || this.latitud() === null || this.longitud() === null) return;
    const raw = this.form.getRawValue();
    this.guardando.set(true);
    this.api
      .actualizarMiTienda({
        nombre: raw.nombre.trim(),
        telefonoContacto: raw.telefonoContacto,
        direccionTexto: raw.direccionTexto.trim(),
        latitud: this.latitud()!,
        longitud: this.longitud()!,
        activa: raw.activa,
      })
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe(() => {
        this.snackBar.open('Configuración de la tienda actualizada', 'Cerrar', { duration: 2800 });
      });
  }
}
