import { Location } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { MaterialModule } from '../../../../shared/material/material.module';
import { AuthApiService } from '../../services/auth-api.service';
import { RolUsuario, VerificacionCorreoPendiente } from '../../models/auth.models';

@Component({
  selector: 'app-login',
  imports: [MaterialModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authApi = inject(AuthApiService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  readonly ocultarContrasena = signal(true);
  readonly enviando = signal(false);

  readonly loginForm = this.formBuilder.nonNullable.group({
    email: [
      (this.location.getState() as { email?: string } | null)?.email ?? '',
      [Validators.required, Validators.email],
    ],
    contrasena: ['', Validators.required],
    modoIngreso: ['CLIENTE' as Extract<RolUsuario, 'CLIENTE' | 'REPARTIDOR'>],
    recordarSesion: [true],
  });

  seleccionarModo(modo: Extract<RolUsuario, 'CLIENTE' | 'REPARTIDOR'>): void {
    this.loginForm.controls.modoIngreso.setValue(modo);
  }

  iniciarSesion(): void {
    if (this.enviando()) {
      return;
    }
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.enviando.set(true);

    const { email, contrasena } = this.loginForm.getRawValue();

    this.authApi
      .acceder({ email, contrasena })
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () => {
          this.snackBar.open('Sesión iniciada correctamente', 'Cerrar', {
            duration: 3500,
          });
          this.router.navigate(['/home']);
        },
        error: (respuesta) => {
          const verificacionCorreoId = respuesta.error?.verificacionCorreoId;
          if (respuesta.status === 403 && typeof verificacionCorreoId === 'string') {
            const state: VerificacionCorreoPendiente = {
              verificacionCorreoId,
              email: email.trim(),
            };
            void this.router.navigate(['/auth/verificar-correo'], { state });
            return;
          }
          const mensaje =
            respuesta.error?.mensaje ?? 'Correo o contraseña incorrectos';
          this.snackBar.open(mensaje, 'Cerrar', { duration: 4500 });
        },
      });
  }

  alternarContrasena(): void {
    this.ocultarContrasena.update((valor) => !valor);
  }
}
