import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';

import { MaterialModule } from '../../../../shared/material/material.module';
import {
  MapaSelectorComponent,
  SeleccionMapa,
} from '../../../../shared/ui/mapa-selector/mapa-selector.component';
import {
  DireccionesApiService,
  DireccionUsuarioItem,
} from '../../services/direcciones-api.service';

@Component({
  selector: 'app-direcciones',
  imports: [MaterialModule, ReactiveFormsModule, MapaSelectorComponent],
  template: `
    <section class="ud-page">
      <header class="ud-header">
        <div>
          <span class="ud-eyebrow">Zona FES Aragón (8 km)</span>
          <h1>Mis direcciones</h1>
          <p>Guarda tus ubicaciones frecuentes dentro de la zona de cobertura.</p>
        </div>
        <button mat-flat-button type="button" (click)="iniciarNueva()">
          <mat-icon>add_location_alt</mat-icon> Nueva dirección
        </button>
      </header>

      @if (mostrarFormulario()) {
        <form class="ud-card form-box" [formGroup]="form" (ngSubmit)="guardar()">
          <h3>{{ editandoId() ? 'Editar dirección' : 'Agregar dirección' }}</h3>
          <div class="ud-grid-2">
            <mat-form-field appearance="outline">
              <mat-label>Alias (Ej. Casa, Edificio A4, Trabajo)</mat-label>
              <input matInput formControlName="alias" maxlength="50">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Dirección completa y referencias</mat-label>
              <input matInput formControlName="direccionTexto" maxlength="255">
            </mat-form-field>
          </div>

          <app-mapa-selector
            [latitud]="latSeleccionada()"
            [longitud]="lngSeleccionada()"
            altura="280px"
            (coordenadasSeleccionadas)="alSeleccionarMapa($event)"
          />

          <mat-checkbox formControlName="esPrincipal">Establecer como dirección principal</mat-checkbox>

          <div class="actions">
            <button mat-button type="button" (click)="cancelarEdicion()">Cancelar</button>
            <button mat-flat-button type="submit" [disabled]="guardando() || !enZona()">
              {{ guardando() ? 'Guardando…' : 'Guardar dirección' }}
            </button>
          </div>
        </form>
      }

      @if (cargando()) {
        <div class="ud-state-card"><mat-spinner diameter="40"></mat-spinner><p>Cargando direcciones…</p></div>
      } @else if (direcciones().length === 0) {
        <div class="ud-state-card">
          <mat-icon>location_on</mat-icon>
          <h2>Aún no tienes direcciones guardadas</h2>
          <p>Registra una dirección dentro del radio de 8 km para agilizar tus pedidos.</p>
        </div>
      } @else {
        <div class="ud-grid-2">
          @for (dir of direcciones(); track dir.id) {
            <article class="ud-card dir-card">
              <div class="dir-top">
                <div>
                  <strong>{{ dir.alias }}</strong>
                  @if (dir.esPrincipal) { <span class="badge-main">Principal</span> }
                </div>
                <small>{{ dir.distanciaCentroKm }} km del centro</small>
              </div>
              <p>{{ dir.direccionTexto }}</p>
              <div class="dir-actions">
                @if (!dir.esPrincipal) {
                  <button mat-stroked-button type="button" (click)="hacerPrincipal(dir.id)">Hacer principal</button>
                }
                <button mat-button type="button" (click)="editar(dir)"><mat-icon>edit</mat-icon> Editar</button>
                <button mat-button type="button" color="warn" (click)="eliminar(dir.id)"><mat-icon>delete</mat-icon> Eliminar</button>
              </div>
            </article>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .form-box { display: flex; flex-direction: column; gap: 14px; }
    .form-box h3 { margin: 0; }
    .actions { display: flex; justify-content: flex-end; gap: 10px; }
    .dir-card { display: flex; flex-direction: column; gap: 10px; }
    .dir-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .badge-main { margin-left: 8px; padding: 2px 9px; border-radius: 999px; background: #dcfce7; color: #15803d; font-size: 0.74rem; font-weight: 700; }
    .dir-card p { margin: 0; color: #475569; font-size: 0.9rem; }
    .dir-actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: auto; }
  `,
})
export class DireccionesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(DireccionesApiService);
  private readonly snackBar = inject(MatSnackBar);

  readonly direcciones = signal<DireccionUsuarioItem[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly mostrarFormulario = signal(false);
  readonly editandoId = signal<number | null>(null);

  readonly latSeleccionada = signal<number | null>(null);
  readonly lngSeleccionada = signal<number | null>(null);
  readonly enZona = signal(false);

  readonly form = this.fb.nonNullable.group({
    alias: ['', [Validators.required, Validators.maxLength(50)]],
    direccionTexto: ['', [Validators.required, Validators.maxLength(255)]],
    esPrincipal: [false],
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.api
      .listar()
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe((res) => this.direcciones.set(res));
  }

  iniciarNueva(): void {
    this.editandoId.set(null);
    this.form.reset({ alias: '', direccionTexto: '', esPrincipal: false });
    this.latSeleccionada.set(null);
    this.lngSeleccionada.set(null);
    this.enZona.set(false);
    this.mostrarFormulario.set(true);
  }

  editar(dir: DireccionUsuarioItem): void {
    this.editandoId.set(dir.id);
    this.form.reset({
      alias: dir.alias,
      direccionTexto: dir.direccionTexto,
      esPrincipal: dir.esPrincipal,
    });
    this.latSeleccionada.set(dir.latitud);
    this.lngSeleccionada.set(dir.longitud);
    this.enZona.set(true);
    this.mostrarFormulario.set(true);
  }

  cancelarEdicion(): void {
    this.mostrarFormulario.set(false);
  }

  alSeleccionarMapa(sel: SeleccionMapa): void {
    this.latSeleccionada.set(sel.latitud);
    this.lngSeleccionada.set(sel.longitud);
    this.enZona.set(sel.dentroDeZona);
  }

  guardar(): void {
    if (this.form.invalid || this.latSeleccionada() === null || this.lngSeleccionada() === null) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    const payload = {
      alias: raw.alias.trim(),
      direccionTexto: raw.direccionTexto.trim(),
      latitud: this.latSeleccionada()!,
      longitud: this.lngSeleccionada()!,
      esPrincipal: raw.esPrincipal,
    };

    this.guardando.set(true);
    const id = this.editandoId();
    const peticion$ = id ? this.api.actualizar(id, payload) : this.api.crear(payload);

    peticion$.pipe(finalize(() => this.guardando.set(false))).subscribe(() => {
      this.snackBar.open('Dirección guardada', 'Cerrar', { duration: 2500 });
      this.mostrarFormulario.set(false);
      this.cargar();
    });
  }

  hacerPrincipal(id: number): void {
    this.api.marcarPrincipal(id).subscribe(() => this.cargar());
  }

  eliminar(id: number): void {
    this.api.eliminar(id).subscribe(() => {
      this.snackBar.open('Dirección eliminada', 'Cerrar', { duration: 2500 });
      this.cargar();
    });
  }
}
