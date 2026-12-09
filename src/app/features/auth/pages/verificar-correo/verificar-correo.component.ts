import { Location } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { MaterialModule } from '../../../../shared/material/material.module';
import { VerificacionCorreoPendiente } from '../../models/auth.models';
import { AuthApiService } from '../../services/auth-api.service';

@Component({
  selector: 'app-verificar-correo',
  imports: [MaterialModule, ReactiveFormsModule, RouterLink],
  templateUrl: './verificar-correo.component.html',
  styleUrl: './verificar-correo.component.css',
})
export class VerificarCorreoComponent {
  private readonly authApi = inject(AuthApiService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly location = inject(Location);

  readonly pendiente = this.location.getState() as Partial<VerificacionCorreoPendiente> | null;
  readonly formulario = new FormGroup({
    codigo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^[0-9]{6}$/)],
    }),
  });
  readonly codigo = this.formulario.controls.codigo;
  readonly enviando = signal(false);
  readonly error = signal('');
  readonly aviso = signal('');

  verificar(): void {
    const id = this.pendiente?.verificacionCorreoId;
    if (!id || this.enviando()) {
      return;
    }
    if (this.codigo.invalid) {
      this.codigo.markAsTouched();
      return;
    }

    this.error.set('');
    this.aviso.set('');
    this.enviando.set(true);
    this.authApi
      .verificarCorreo(id, this.codigo.value)
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () => {
          this.snackBar.open('Correo verificado. Ya puedes iniciar sesión.', 'Cerrar', {
            duration: 3500,
          });
          void this.router.navigate(['/auth/login'], {
            state: { email: this.pendiente?.email },
            replaceUrl: true,
          });
        },
        error: (respuesta) => {
          this.error.set(respuesta.error?.mensaje ?? 'No fue posible verificar el código.');
        },
      });
  }

  reenviar(): void {
    const id = this.pendiente?.verificacionCorreoId;
    if (!id || this.enviando()) {
      return;
    }

    this.error.set('');
    this.aviso.set('');
    this.enviando.set(true);
    this.authApi
      .reenviarCodigo(id)
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () => {
          this.codigo.reset();
          this.aviso.set('Enviamos un código nuevo a tu correo.');
        },
        error: (respuesta) => {
          this.error.set(respuesta.error?.mensaje ?? 'No fue posible reenviar el código.');
        },
      });
  }
}
