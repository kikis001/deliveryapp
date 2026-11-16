import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';

import { MaterialModule } from '../../../../shared/material/material.module';

interface WorkspaceData {
  titulo: string;
  descripcion: string;
  icono: string;
  accion?: string;
  accionIcono?: string;
  vacioTitulo: string;
  vacioDescripcion: string;
}

@Component({
  selector: 'app-workspace',
  imports: [MaterialModule],
  templateUrl: './workspace.component.html',
  styleUrl: './workspace.component.css',
})
export class WorkspaceComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly snackBar = inject(MatSnackBar);
  readonly data = this.route.snapshot.data as WorkspaceData;

  ejecutarAccion(): void {
    this.snackBar.open(
      'La vista está preparada; falta conectar esta operación con su endpoint.',
      'Cerrar',
      { duration: 3500 },
    );
  }
}
