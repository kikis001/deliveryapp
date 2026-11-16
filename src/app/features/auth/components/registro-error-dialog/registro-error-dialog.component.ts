import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

import { MaterialModule } from '../../../../shared/material/material.module';

export interface RegistroErrorDialogData {
  mensaje: string;
}

@Component({
  selector: 'app-registro-error-dialog',
  imports: [MaterialModule],
  template: `
    <div class="dialog-icon" aria-hidden="true">
      <mat-icon>error_outline</mat-icon>
    </div>

    <h2 mat-dialog-title>No se pudo crear la cuenta</h2>

    <mat-dialog-content>
      <p>{{ data.mensaje }}</p>
      <p class="dialog-hint">Revisa el dato e inténtalo nuevamente.</p>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-flat-button type="button" (click)="aceptar()">
        Aceptar
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    :host {
      display: block;
      min-width: min(420px, calc(100vw - 48px));
      padding-top: 24px;
    }

    .dialog-icon {
      display: grid;
      width: 52px;
      height: 52px;
      margin: 0 24px 4px;
      place-items: center;
      border-radius: 50%;
      background: #ffdad6;
      color: #ba1a1a;
    }

    .dialog-icon mat-icon {
      width: 30px;
      height: 30px;
      font-size: 30px;
    }

    [mat-dialog-title] {
      padding-top: 12px;
      font-weight: 700;
    }

    mat-dialog-content p {
      margin: 0;
      line-height: 1.5;
    }

    .dialog-hint {
      margin-top: 8px !important;
      color: #687386;
      font-size: .9rem;
    }

    mat-dialog-actions {
      padding: 16px 24px 24px;
    }

    mat-dialog-actions button {
      min-width: 112px;
      border-radius: 999px;
    }
  `],
})
export class RegistroErrorDialogComponent {
  readonly data = inject<RegistroErrorDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<RegistroErrorDialogComponent>);

  aceptar(): void {
    this.dialogRef.close();
  }
}
