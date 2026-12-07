import { BreakpointObserver } from '@angular/cdk/layout';
import { StepperOrientation } from '@angular/cdk/stepper';
import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { Router, RouterLink } from '@angular/router';
import { finalize, map, switchMap } from 'rxjs';

import { MaterialModule } from '../../../../shared/material/material.module';
import {
  MapaSelectorComponent,
  SeleccionMapa,
} from '../../../../shared/ui/mapa-selector/mapa-selector.component';
import { RegistroErrorDialogComponent } from '../../components/registro-error-dialog/registro-error-dialog.component';
import { RolRegistro } from '../../models/auth.models';
import { AuthApiService } from '../../services/auth-api.service';

const contrasenasIguales: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const contrasena = control.get('contrasena')?.value;
  const confirmacion = control.get('confirmacion')?.value;

  return contrasena === confirmacion
    ? null
    : { contrasenasDiferentes: true };
};

const rangoHorarioValido: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  if (!control.get('estaAbierto')?.value) {
    return null;
  }

  const apertura = control.get('horaApertura')?.value;
  const cierre = control.get('horaCierre')?.value;

  return apertura && cierre && apertura < cierre
    ? null
    : { rangoHorarioInvalido: true };
};

const TELEFONO_MEXICANO = /^\d{2} \d{4} \d{4}$/;

@Component({
  selector: 'app-registro',
  imports: [MaterialModule, ReactiveFormsModule, RouterLink, MapaSelectorComponent],
  templateUrl: './registro.component.html',
  styleUrl: './registro.component.css',
})
export class RegistroComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authApi = inject(AuthApiService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly breakpointObserver = inject(BreakpointObserver);

  readonly ocultarContrasena = signal(true);
  readonly ocultarConfirmacion = signal(true);
  readonly enviando = signal(false);
  readonly fueraDeZona = signal(false);

  alSeleccionarMapaTienda(seleccion: SeleccionMapa): void {
    this.tienda.controls.latitud.setValue(String(seleccion.latitud));
    this.tienda.controls.longitud.setValue(String(seleccion.longitud));
    this.tienda.controls.latitud.markAsTouched();
    this.tienda.controls.longitud.markAsTouched();
    this.fueraDeZona.set(!seleccion.dentroDeZona);
    if (!seleccion.dentroDeZona) {
      this.tienda.controls.latitud.setErrors({ fueraDeZona: true });
    }
  }

  get latitudTiendaNum(): number | null {
    const v = this.tienda.controls.latitud.value;
    return v !== '' ? Number(v) : null;
  }

  get longitudTiendaNum(): number | null {
    const v = this.tienda.controls.longitud.value;
    return v !== '' ? Number(v) : null;
  }

  readonly diasSemana = [
    { valor: 1, etiqueta: 'Lunes' },
    { valor: 2, etiqueta: 'Martes' },
    { valor: 3, etiqueta: 'Miércoles' },
    { valor: 4, etiqueta: 'Jueves' },
    { valor: 5, etiqueta: 'Viernes' },
    { valor: 6, etiqueta: 'Sábado' },
    { valor: 7, etiqueta: 'Domingo' },
  ];

  readonly stepperOrientation = toSignal(
    this.breakpointObserver
      .observe('(max-width: 760px)')
      .pipe(
        map(({ matches }): StepperOrientation =>
          matches ? 'vertical' : 'horizontal',
        ),
      ),
    { initialValue: 'horizontal' as StepperOrientation },
  );

  readonly registroForm = this.formBuilder.nonNullable.group({
    tipoCuenta: this.formBuilder.nonNullable.group({
      rol: ['' as RolRegistro | '', Validators.required],
    }),
    datosRegistro: this.formBuilder.nonNullable.group(
      {
        nombre: [
          '',
          [Validators.required, Validators.maxLength(100)],
        ],
        apellidoPaterno: [
          '',
          [Validators.required, Validators.maxLength(100)],
        ],
        apellidoMaterno: ['', Validators.maxLength(100)],
        email: [
          '',
          [Validators.required, Validators.email, Validators.maxLength(150)],
        ],
        telefono: [
          '',
          [
            Validators.required,
            Validators.maxLength(20),
            Validators.pattern(TELEFONO_MEXICANO),
          ],
        ],
        contrasena: [
          '',
          [Validators.required, Validators.minLength(8), Validators.maxLength(72)],
        ],
        confirmacion: ['', Validators.required],
        tienda: this.formBuilder.nonNullable.group({
          usarTelefonoUsuario: [true],
          nombre: ['', Validators.maxLength(150)],
          telefonoContacto: [
            '',
            [Validators.maxLength(20), Validators.pattern(TELEFONO_MEXICANO)],
          ],
          direccionTexto: ['', Validators.maxLength(255)],
          latitud: ['', [Validators.min(-90), Validators.max(90)]],
          longitud: ['', [Validators.min(-180), Validators.max(180)]],
          horarios: this.formBuilder.nonNullable.array(
            this.diasSemana.map(({ valor }, indice) =>
              this.crearHorario(valor, indice < 6),
            ),
          ),
        }),
      },
      { validators: contrasenasIguales },
    ),
    confirmacion: this.formBuilder.nonNullable.group({
      terminos: [false, Validators.requiredTrue],
    }),
  });

  get tipoCuenta() {
    return this.registroForm.controls.tipoCuenta;
  }

  get datosRegistro() {
    return this.registroForm.controls.datosRegistro;
  }

  get tienda() {
    return this.datosRegistro.controls.tienda;
  }

  get horarios() {
    return this.tienda.controls.horarios;
  }

  get confirmacion() {
    return this.registroForm.controls.confirmacion;
  }

  seleccionarRol(rol: RolRegistro): void {
    this.tipoCuenta.controls.rol.setValue(rol);
    this.tipoCuenta.controls.rol.markAsTouched();

    const esAdministrador = rol === 'ADMIN_TIENDA';
    this.actualizarValidadoresTienda(esAdministrador);

    if (esAdministrador) {
      this.sincronizarTelefonoTienda();
    }
  }

  alternarContrasena(): void {
    this.ocultarContrasena.update((valor) => !valor);
  }

  alternarConfirmacion(): void {
    this.ocultarConfirmacion.update((valor) => !valor);
  }

  formatearTelefono(evento: Event, destino: 'usuario' | 'tienda'): void {
    const input = evento.target as HTMLInputElement;
    const digitos = input.value.replace(/\D/g, '').slice(0, 10);
    const telefono = [
      digitos.slice(0, 2),
      digitos.slice(2, 6),
      digitos.slice(6, 10),
    ]
      .filter(Boolean)
      .join(' ');

    input.value = telefono;

    const control =
      destino === 'usuario'
        ? this.datosRegistro.controls.telefono
        : this.tienda.controls.telefonoContacto;

    control.setValue(telefono);
    control.markAsTouched();

    if (
      destino === 'usuario' &&
      this.tienda.controls.usarTelefonoUsuario.value
    ) {
      this.tienda.controls.telefonoContacto.setValue(telefono);
    }
  }

  sincronizarTelefonoTienda(): void {
    if (this.tienda.controls.usarTelefonoUsuario.value) {
      this.tienda.controls.telefonoContacto.setValue(
        this.datosRegistro.controls.telefono.value,
      );
      this.tienda.controls.telefonoContacto.updateValueAndValidity();
    }
  }

  cantidadDiasAbiertos(): number {
    return this.horarios.controls.filter(
      (horario) => horario.controls.estaAbierto.value,
    ).length;
  }

  registrar(): void {
    if (this.registroForm.invalid) {
      this.registroForm.markAllAsTouched();
      return;
    }

    const { rol } = this.tipoCuenta.getRawValue();
    const datos = this.datosRegistro.getRawValue();

    this.enviando.set(true);

    const solicitud = {
      nombre: datos.nombre.trim(),
      apellidoPaterno: datos.apellidoPaterno.trim(),
      apellidoMaterno: this.normalizarTextoOpcional(datos.apellidoMaterno),
      email: datos.email.trim().toLowerCase(),
      contrasena: datos.contrasena,
      telefono: datos.telefono,
      rol: rol as RolRegistro,
      tienda:
        rol === 'ADMIN_TIENDA'
          ? {
              nombre: datos.tienda.nombre.trim(),
              telefonoContacto: datos.tienda.telefonoContacto,
              direccionTexto: datos.tienda.direccionTexto.trim(),
              latitud: Number(datos.tienda.latitud),
              longitud: Number(datos.tienda.longitud),
              horarios: datos.tienda.horarios
                .filter((horario) => horario.estaAbierto)
                .map(({ diaSemana, horaApertura, horaCierre }) => ({
                  diaSemana,
                  horaApertura,
                  horaCierre,
                })),
            }
          : null,
    };

    this.authApi
      .registrar(solicitud)
      .pipe(
        switchMap((respuestaRegistro) =>
          this.authApi
            .acceder({
              email: solicitud.email,
              contrasena: solicitud.contrasena,
            })
            .pipe(map(() => respuestaRegistro)),
        ),
        finalize(() => this.enviando.set(false)),
      )
      .subscribe({
        next: (respuesta) => {
          this.snackBar.open(respuesta.mensaje, 'Cerrar', { duration: 3500 });
          void this.router.navigateByUrl('/home', { replaceUrl: true });
        },
        error: (respuesta) => {
          const mensaje =
            respuesta.error?.detail ??
            respuesta.error?.mensaje ??
            respuesta.error?.error ??
            'No fue posible crear la cuenta';

          this.dialog.open(RegistroErrorDialogComponent, {
            data: { mensaje },
            disableClose: true,
            autoFocus: 'first-tabbable',
            restoreFocus: true,
          });
        },
      });
  }

  private crearHorario(diaSemana: number, estaAbierto: boolean) {
    return this.formBuilder.nonNullable.group(
      {
        diaSemana: [diaSemana],
        horaApertura: ['08:00', Validators.required],
        horaCierre: ['18:00', Validators.required],
        estaAbierto: [estaAbierto],
      },
      { validators: rangoHorarioValido },
    );
  }

  private normalizarTextoOpcional(valor: string): string | null {
    const texto = valor.trim();
    return texto ? texto : null;
  }

  private actualizarValidadoresTienda(esAdministrador: boolean): void {
    if (esAdministrador) {
      this.tienda.enable({ emitEvent: false });
    } else {
      this.tienda.disable({ emitEvent: false });
    }

    const controlesObligatorios = [
      this.tienda.controls.nombre,
      this.tienda.controls.telefonoContacto,
      this.tienda.controls.direccionTexto,
      this.tienda.controls.latitud,
      this.tienda.controls.longitud,
    ];

    for (const control of controlesObligatorios) {
      if (esAdministrador) {
        control.addValidators(Validators.required);
      } else {
        control.removeValidators(Validators.required);
      }
      control.updateValueAndValidity();
    }
  }
}
