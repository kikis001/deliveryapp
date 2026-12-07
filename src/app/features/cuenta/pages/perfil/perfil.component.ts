import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';

import { ETIQUETAS_ROL } from '../../../../core/navigation/navigation.config';
import { MaterialModule } from '../../../../shared/material/material.module';
import {
  CuentaApiService,
  PerfilUsuario,
} from '../../services/cuenta-api.service';

@Component({
  selector: 'app-perfil',
  imports: [MaterialModule, ReactiveFormsModule],
  template: `
    <section class="ud-page">
      <header class="ud-header">
        <div>
          <span class="ud-eyebrow">Datos personales</span>
          <h1>Mi perfil</h1>
          <p>Mantén actualizado tu nombre y teléfono de contacto para tus entregas y pedidos.</p>
        </div>
      </header>

      @if (cargando()) {
        <div class="ud-state-card"><mat-spinner diameter="40"></mat-spinner><p>Cargando perfil…</p></div>
      } @else {
        @if (perfil(); as p) {
          <form class="ud-card profile-form" [formGroup]="form" (ngSubmit)="guardar()">
            <div class="identity-bar">
              <span class="avatar-lg">{{ p.nombre.charAt(0).toUpperCase() }}</span>
              <div>
                <strong>{{ p.email }}</strong>
                <small>{{ etiquetaRol(p.rol) }}</small>
              </div>
            </div>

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
                <mat-label>Apellido materno</mat-label>
                <input matInput formControlName="apellidoMaterno" maxlength="100">
              </mat-form-field>
            </div>

            <mat-form-field appearance="outline">
              <mat-label>Teléfono de contacto (10 dígitos)</mat-label>
              <input matInput formControlName="telefono" maxlength="14">
            </mat-form-field>

            <div class="actions">
              <button mat-flat-button type="submit" [disabled]="form.invalid || guardando()">
                <mat-icon>save</mat-icon> {{ guardando() ? 'Guardando…' : 'Guardar cambios' }}
              </button>
            </div>
          </form>
        }
      }
    </section>
  `,
  styles: `
    .profile-form { display: flex; flex-direction: column; gap: 16px; max-width: 780px; }
    .identity-bar { display: flex; align-items: center; gap: 14px; padding-bottom: 14px; border-bottom: 1px solid #f1f5f9; }
    .avatar-lg { width: 48px; height: 48px; border-radius: 50%; background: #0866c7; color: #fff; display: grid; place-items: center; font-weight: 800; font-size: 1.2rem; }
    .identity-bar strong { display: block; }
    .identity-bar small { color: #64748b; }
    .actions { display: flex; justify-content: flex-end; }
  `,
})
export class PerfilComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(CuentaApiService);
  private readonly snackBar = inject(MatSnackBar);

  readonly perfil = signal<PerfilUsuario | null>(null);
  readonly cargando = signal(true);
  readonly guardando = signal(false);

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    apellidoPaterno: ['', [Validators.required, Validators.maxLength(100)]],
    apellidoMaterno: [''],
    telefono: ['', [Validators.required, Validators.minLength(10)]],
  });

  ngOnInit(): void {
    this.api
      .obtenerPerfil()
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe((p) => {
        this.perfil.set(p);
        this.form.reset({
          nombre: p.nombre,
          apellidoPaterno: p.apellidoPaterno,
          apellidoMaterno: p.apellidoMaterno ?? '',
          telefono: p.telefono,
        });
      });
  }

  guardar(): void {
    if (this.form.invalid) return;
    const raw = this.form.getRawValue();
    this.guardando.set(true);
    this.api
      .actualizarPerfil({
        nombre: raw.nombre.trim(),
        apellidoPaterno: raw.apellidoPaterno.trim(),
        apellidoMaterno: raw.apellidoMaterno.trim() || null,
        telefono: raw.telefono,
      })
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe((actualizado) => {
        this.perfil.set(actualizado);
        this.snackBar.open('Perfil actualizado', 'Cerrar', { duration: 2500 });
      });
  }

  etiquetaRol(rol: keyof typeof ETIQUETAS_ROL): string {
    return ETIQUETAS_ROL[rol] ?? rol;
  }
}
