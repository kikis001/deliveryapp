import { Component, computed, inject, OnDestroy, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize, of, switchMap } from 'rxjs';

import { MaterialModule } from '../../../../shared/material/material.module';
import { ProductoResumen } from '../../../catalogo/models/catalogo.models';
import { TiendaAdminApiService } from '../../services/tienda-admin-api.service';

export interface ProductoDialogData {
  tiendaId: number;
  producto?: ProductoResumen;
}

const MAX_BYTES = 5 * 1024 * 1024;
const TIPOS_PERMITIDOS = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];

@Component({
  selector: 'app-producto-form-dialog',
  imports: [MaterialModule, ReactiveFormsModule],
  template: `
    <div class="modal-header">
      <h2 mat-dialog-title>{{ esEdicion ? 'Editar producto' : 'Nuevo producto' }}</h2>
      <button mat-icon-button type="button" (click)="cerrar()" aria-label="Cerrar">
        <mat-icon>close</mat-icon>
      </button>
    </div>

    <form [formGroup]="form" (ngSubmit)="guardar()">
      <mat-dialog-content class="modal-body">
        <input
          #selectorArchivo
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          hidden
          (change)="alElegirArchivo($event)"
        >

        <div
          class="upload-zone"
          [class.dragging]="arrastrando()"
          (dragover)="alArrastrar($event, true)"
          (dragleave)="alArrastrar($event, false)"
          (drop)="alSoltar($event)"
        >
          @if (vistaPreviaEfectiva()) {
            <div class="preview-wrapper">
              <img [src]="vistaPreviaEfectiva()!" alt="Vista previa del producto">
              <div class="preview-actions">
                <button mat-stroked-button type="button" (click)="selectorArchivo.click()">
                  <mat-icon>photo_library</mat-icon> Cambiar imagen
                </button>
                <button mat-button color="warn" type="button" (click)="quitarImagen()">
                  <mat-icon>delete_outline</mat-icon> Quitar
                </button>
              </div>
              @if (nombreArchivo()) {
                <small class="file-meta">{{ nombreArchivo() }}</small>
              }
            </div>
          } @else {
            <button class="drop-trigger" type="button" (click)="selectorArchivo.click()">
              <span class="icon-circle"><mat-icon>add_photo_alternate</mat-icon></span>
              <strong>Seleccionar imagen desde tu equipo</strong>
              <small>Haz clic para abrir el explorador de archivos o arrastra aquí (JPG, PNG, WEBP · máx. 5 MB)</small>
            </button>
          }
        </div>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Nombre del producto</mat-label>
          <input matInput formControlName="nombre" maxlength="150">
          @if (form.controls.nombre.hasError('required')) {
            <mat-error>El nombre es obligatorio</mat-error>
          }
        </mat-form-field>

        <div class="ud-grid-2">
          <mat-form-field appearance="outline">
            <mat-label>Precio (MXN)</mat-label>
            <input matInput type="number" min="0.50" step="0.50" formControlName="precioActual">
            @if (form.controls.precioActual.invalid) {
              <mat-error>Ingresa un precio mayor a 0</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Stock disponible (unidades)</mat-label>
            <input matInput type="number" min="0" step="1" formControlName="stock">
            @if (form.controls.stock.invalid) {
              <mat-error>Ingresa un stock igual o mayor a 0</mat-error>
            }
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Descripción (opcional)</mat-label>
          <textarea matInput rows="3" formControlName="descripcion" maxlength="1000"></textarea>
        </mat-form-field>

        <mat-checkbox formControlName="activo">
          Producto activo y disponible en el catálogo
        </mat-checkbox>
      </mat-dialog-content>

      <mat-dialog-actions align="end" class="modal-footer">
        <button mat-button type="button" [disabled]="guardando()" (click)="cerrar()">
          Cancelar
        </button>
        <button mat-flat-button type="submit" [disabled]="form.invalid || guardando()">
          <mat-icon>save</mat-icon>
          {{ guardando() ? 'Guardando…' : esEdicion ? 'Guardar cambios' : 'Crear producto' }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .modal-header { display: flex; align-items: center; justify-content: space-between; padding: 14px 20px 0 8px; }
    .modal-header h2 { margin: 0; }
    .modal-body { display: flex; flex-direction: column; gap: 14px; padding-top: 12px; }
    .w-full { width: 100%; }
    .upload-zone { border: 2px dashed #cbd5e1; border-radius: 16px; background: #f8fafc; overflow: hidden; transition: border-color 0.15s, background 0.15s; }
    .upload-zone.dragging { border-color: #0866c7; background: #eaf2ff; }
    .drop-trigger { width: 100%; border: 0; background: transparent; padding: 24px 18px; display: flex; flex-direction: column; align-items: center; gap: 6px; cursor: pointer; text-align: center; }
    .icon-circle { width: 52px; height: 52px; border-radius: 50%; background: #eaf2ff; color: #0866c7; display: grid; place-items: center; margin-bottom: 4px; }
    .icon-circle mat-icon { width: 28px; height: 28px; font-size: 28px; }
    .drop-trigger strong { color: #0f172a; font-size: 0.95rem; }
    .drop-trigger small { color: #64748b; font-size: 0.8rem; max-width: 380px; }
    .preview-wrapper { padding: 14px; display: flex; flex-direction: column; align-items: center; gap: 10px; }
    .preview-wrapper img { width: 100%; max-height: 210px; object-fit: cover; border-radius: 12px; border: 1px solid #e2e8f0; }
    .preview-actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .file-meta { color: #475569; font-size: 0.78rem; }
    .modal-footer { padding: 12px 24px 18px; gap: 8px; }
  `,
})
export class ProductoFormDialogComponent implements OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(TiendaAdminApiService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialogRef = inject(MatDialogRef<ProductoFormDialogComponent>);
  readonly data = inject<ProductoDialogData>(MAT_DIALOG_DATA);

  readonly esEdicion = Boolean(this.data.producto);
  readonly guardando = signal(false);
  readonly arrastrando = signal(false);

  private readonly archivo = signal<File | null>(null);
  private readonly blobUrl = signal<string | null>(null);
  private readonly urlExistente = signal<string | null>(
    this.data.producto?.urlImagen ?? null,
  );

  readonly nombreArchivo = computed(() => {
    const f = this.archivo();
    if (!f) return null;
    const kb = (f.size / 1024).toFixed(0);
    return `${f.name} (${kb} KB)`;
  });

  readonly vistaPreviaEfectiva = computed(
    () => this.blobUrl() ?? this.urlExistente(),
  );

  readonly form = this.fb.nonNullable.group({
    nombre: [
      this.data.producto?.nombre ?? '',
      [Validators.required, Validators.maxLength(150)],
    ],
    precioActual: [
      this.data.producto?.precioActual ?? 50,
      [Validators.required, Validators.min(0.01)],
    ],
    stock: [
      this.data.producto?.stock ?? 10,
      [Validators.required, Validators.min(0)],
    ],
    descripcion: [this.data.producto?.descripcion ?? ''],
    activo: [this.data.producto?.activo ?? true],
  });

  alElegirArchivo(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const seleccionado = input.files?.[0];
    if (seleccionado) {
      this.procesarArchivo(seleccionado);
    }
    input.value = '';
  }

  alArrastrar(ev: DragEvent, activo: boolean): void {
    ev.preventDefault();
    this.arrastrando.set(activo);
  }

  alSoltar(ev: DragEvent): void {
    ev.preventDefault();
    this.arrastrando.set(false);
    const soltado = ev.dataTransfer?.files?.[0];
    if (soltado) {
      this.procesarArchivo(soltado);
    }
  }

  quitarImagen(): void {
    this.limpiarBlob();
    this.archivo.set(null);
    this.urlExistente.set(null);
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const archivoSubir = this.archivo();
    this.guardando.set(true);

    const urlFinal$ = archivoSubir
      ? this.api.subirImagenProducto(archivoSubir).pipe(
          switchMap((res) => of(res.url)),
        )
      : of(this.urlExistente());

    urlFinal$
      .pipe(
        switchMap((urlImagen) => {
          const payload = {
            nombre: raw.nombre.trim(),
            precioActual: Number(raw.precioActual),
            stock: Math.max(0, Math.floor(Number(raw.stock))),
            descripcion: raw.descripcion.trim() || null,
            urlImagen,
            activo: raw.activo,
          };
          return this.data.producto
            ? this.api.actualizarProducto(this.data.producto.id, payload)
            : this.api.crearProducto(this.data.tiendaId, payload);
        }),
        finalize(() => this.guardando.set(false)),
      )
      .subscribe((guardado) => {
        this.dialogRef.close(guardado);
      });
  }

  cerrar(): void {
    this.dialogRef.close(null);
  }

  ngOnDestroy(): void {
    this.limpiarBlob();
  }

  private procesarArchivo(file: File): void {
    if (!TIPOS_PERMITIDOS.includes(file.type.toLowerCase())) {
      this.snackBar.open(
        'Formato no compatible. Elige una imagen JPG, PNG, WEBP o GIF.',
        'Cerrar',
        { duration: 3500 },
      );
      return;
    }
    if (file.size > MAX_BYTES) {
      this.snackBar.open(
        'La imagen supera los 5 MB permitidos.',
        'Cerrar',
        { duration: 3500 },
      );
      return;
    }

    this.limpiarBlob();
    this.archivo.set(file);
    this.blobUrl.set(URL.createObjectURL(file));
  }

  private limpiarBlob(): void {
    const actual = this.blobUrl();
    if (actual) {
      URL.revokeObjectURL(actual);
      this.blobUrl.set(null);
    }
  }
}
