import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';

import { TokenStorageService } from '../../../../core/auth/token-storage.service';
import { MaterialModule } from '../../../../shared/material/material.module';
import {
  EmpleadoItem,
  TiendaAdminApiService,
} from '../../services/tienda-admin-api.service';

@Component({
  selector: 'app-empleados-gestion',
  imports: [MaterialModule, ReactiveFormsModule],
  template: `
    <section class="ud-page">
      <header class="ud-header">
        <div>
          <span class="ud-eyebrow">Equipo de tienda</span>
          <h1>Empleados asignados</h1>
          <p>Tus empleados pueden atender la cola de pedidos y administrar productos.</p>
        </div>
        <button mat-flat-button type="button" (click)="mostrarFormulario.set(!mostrarFormulario())">
          <mat-icon>person_add</mat-icon> Agregar empleado
        </button>
      </header>

      @if (mostrarFormulario()) {
        <form class="ud-card emp-form" [formGroup]="form" (ngSubmit)="crear()">
          <h3>Registrar cuenta de empleado</h3>
          <div class="ud-grid-3">
            <mat-form-field appearance="outline">
              <mat-label>Nombre</mat-label>
              <input matInput formControlName="nombre" maxlength="100">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Apellido paterno</mat-label>
              <input matInput formControlName="apellidoPaterno" maxlength="100">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Apellido materno (opcional)</mat-label>
              <input matInput formControlName="apellidoMaterno" maxlength="100">
            </mat-form-field>
          </div>

          <div class="ud-grid-3">
            <mat-form-field appearance="outline">
              <mat-label>Correo electrónico</mat-label>
              <input matInput type="email" formControlName="email" maxlength="150">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Teléfono (10 dígitos)</mat-label>
              <input matInput formControlName="telefono" maxlength="14" placeholder="5512345678">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Contraseña inicial (mín. 8)</mat-label>
              <input matInput type="password" formControlName="contrasena" minlength="8" maxlength="72">
            </mat-form-field>
          </div>

          <div class="actions">
            <button mat-button type="button" (click)="mostrarFormulario.set(false)">Cancelar</button>
            <button mat-flat-button type="submit" [disabled]="form.invalid || guardando()">
              {{ guardando() ? 'Registrando…' : 'Crear empleado' }}
            </button>
          </div>
        </form>
      }

      @if (cargando()) {
        <div class="ud-state-card"><mat-spinner diameter="40"></mat-spinner><p>Cargando equipo…</p></div>
      } @else if (empleados().length === 0) {
        <div class="ud-state-card">
          <mat-icon>groups</mat-icon>
          <h2>No tienes empleados registrados</h2>
          <p>Crea cuentas de empleado para delegar la preparación de pedidos.</p>
        </div>
      } @else {
        <div class="ud-grid-2">
          @for (emp of empleados(); track emp.id) {
            <article class="ud-card emp-card">
              <div class="emp-top">
                <div>
                  <strong>{{ emp.nombre }} {{ emp.apellidoPaterno }} {{ emp.apellidoMaterno || '' }}</strong>
                  <small>{{ emp.email }} · {{ emp.telefono }}</small>
                </div>
                <span class="badge" [class.off]="!emp.activo">{{ emp.activo ? 'Activo' : 'Inactivo' }}</span>
              </div>
              <div class="actions">
                <button mat-stroked-button type="button" (click)="alternarEstado(emp)">
                  <mat-icon>{{ emp.activo ? 'person_off' : 'how_to_reg' }}</mat-icon>
                  {{ emp.activo ? 'Desactivar acceso' : 'Reactivar acceso' }}
                </button>
              </div>
            </article>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .emp-form { display: flex; flex-direction: column; gap: 12px; }
    .emp-form h3 { margin: 0 0 4px; }
    .actions { display: flex; justify-content: flex-end; gap: 10px; }
    .emp-card { display: flex; flex-direction: column; gap: 12px; }
    .emp-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
    .emp-top strong { display: block; }
    .emp-top small { color: #64748b; }
    .badge { padding: 3px 10px; border-radius: 999px; font-size: 0.74rem; font-weight: 700; background: #dcfce7; color: #15803d; }
    .badge.off { background: #fee2e2; color: #b91c1c; }
  `,
})
export class EmpleadosGestionComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(TiendaAdminApiService);
  private readonly tokenStorage = inject(TokenStorageService);
  private readonly snackBar = inject(MatSnackBar);

  private readonly tiendaId = this.tokenStorage.obtenerSesion()?.tiendaId ?? 0;

  readonly empleados = signal<EmpleadoItem[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly mostrarFormulario = signal(false);

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    apellidoPaterno: ['', [Validators.required, Validators.maxLength(100)]],
    apellidoMaterno: [''],
    email: ['', [Validators.required, Validators.email]],
    telefono: ['', [Validators.required, Validators.minLength(10)]],
    contrasena: ['', [Validators.required, Validators.minLength(8)]],
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    if (!this.tiendaId) return;
    this.cargando.set(true);
    this.api
      .listarEmpleados(this.tiendaId)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe((res) => this.empleados.set(res));
  }

  crear(): void {
    if (this.form.invalid || !this.tiendaId) return;
    const raw = this.form.getRawValue();
    this.guardando.set(true);
    this.api
      .crearEmpleado(this.tiendaId, {
        nombre: raw.nombre.trim(),
        apellidoPaterno: raw.apellidoPaterno.trim(),
        apellidoMaterno: raw.apellidoMaterno.trim() || null,
        email: raw.email.trim(),
        telefono: raw.telefono,
        contrasena: raw.contrasena,
      })
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe(() => {
        this.snackBar.open('Empleado registrado con éxito', 'Cerrar', { duration: 2800 });
        this.form.reset();
        this.mostrarFormulario.set(false);
        this.cargar();
      });
  }

  alternarEstado(emp: EmpleadoItem): void {
    this.api.cambiarEstadoEmpleado(emp.id, !emp.activo).subscribe(() => {
      this.snackBar.open('Estado del empleado actualizado', 'Cerrar', { duration: 2400 });
      this.cargar();
    });
  }
}
