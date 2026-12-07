import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatStepperModule } from '@angular/material/stepper';

import { ETIQUETAS_ROL } from '../../../core/navigation/navigation.config';
import { EstadoPedido, EventoRastreo } from '../../models/pedido.models';

interface PasoVista {
  clave: EstadoPedido;
  titulo: string;
  descripcion: string;
  completado: boolean;
  activo: boolean;
  evento: EventoRastreo | null;
}

const FLUJO_PASOS: { clave: EstadoPedido; titulo: string; descripcion: string }[] = [
  { clave: 'RECIBIDO', titulo: 'Recibido', descripcion: 'La tienda recibió tu pedido' },
  { clave: 'PREPARANDO', titulo: 'Preparando', descripcion: 'El local prepara tus productos' },
  { clave: 'LISTO_PARA_RECOGER', titulo: 'Enviar con repartidor', descripcion: 'Listo para entrega al repartidor' },
  { clave: 'EN_CAMINO', titulo: 'En camino', descripcion: 'El repartidor lleva tu pedido' },
  { clave: 'ENTREGADO', titulo: 'Entregado', descripcion: 'Pedido entregado con éxito' },
];

@Component({
  selector: 'app-pedido-stepper',
  imports: [MatStepperModule, MatIconModule, DatePipe],
  template: `
    @if (estatus() === 'CANCELADO') {
      <div class="cancel-banner">
        <mat-icon>cancel</mat-icon>
        <div>
          <strong>Pedido cancelado</strong>
          <p>{{ ultimoEvento()?.comentario || 'Este pedido fue cancelado.' }}</p>
          @if (ultimoEvento(); as ev) {
            <small>{{ ev.fechaHora | date:'dd/MM/yyyy HH:mm' }} · {{ ev.actorNombre }}</small>
          }
        </div>
      </div>
    } @else {
      <mat-stepper [selectedIndex]="indiceActual()" orientation="vertical" class="tracking-stepper">
        @for (paso of pasos(); track paso.clave) {
          <mat-step [completed]="paso.completado" [editable]="false">
            <ng-template matStepLabel>
              <div class="step-head">
                <strong>{{ paso.titulo }}</strong>
                @if (paso.evento; as ev) {
                  <span class="step-time">{{ ev.fechaHora | date:'dd/MM/yyyy HH:mm:ss' }}</span>
                }
              </div>
            </ng-template>
            <div class="step-body">
              <p>{{ paso.evento?.comentario || paso.descripcion }}</p>
              @if (paso.evento; as ev) {
                <small>Por {{ ev.actorNombre }} ({{ etiquetaRol(ev.rolActor) }})</small>
              }
            </div>
          </mat-step>
        }
      </mat-stepper>
    }

    @if (eventos().length > 0) {
      <div class="bitacora">
        <h4>Bitácora completa de rastreo</h4>
        @for (ev of eventos(); track ev.id) {
          <div class="bitacora-row">
            <span class="dot"></span>
            <div>
              <strong>{{ ev.etiquetaEstado }}</strong>
              <span> — {{ ev.comentario || 'Actualización registrada' }}</span>
              <small>
                {{ ev.fechaHora | date:'dd/MM/yyyy HH:mm:ss' }} ·
                {{ ev.actorNombre }} ({{ etiquetaRol(ev.rolActor) }})
              </small>
            </div>
          </div>
        }
      </div>
    }
  `,
  styles: `
    .tracking-stepper { background: transparent; }
    .step-head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .step-time { font-size: 0.76rem; color: #0866c7; background: #eaf2ff; padding: 2px 8px; border-radius: 999px; font-weight: 600; }
    .step-body p { margin: 4px 0 2px; color: #334155; font-size: 0.88rem; }
    .step-body small { color: #64748b; font-size: 0.78rem; }
    .cancel-banner { display: flex; gap: 12px; align-items: flex-start; padding: 16px; border-radius: 14px; background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; }
    .cancel-banner p { margin: 4px 0; font-size: 0.88rem; }
    .bitacora { margin-top: 16px; padding-top: 14px; border-top: 1px solid #e2e8f0; display: flex; flex-direction: column; gap: 10px; }
    .bitacora h4 { margin: 0 0 4px; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.05em; color: #475569; }
    .bitacora-row { display: flex; gap: 10px; align-items: flex-start; font-size: 0.84rem; color: #1e293b; }
    .bitacora-row small { display: block; color: #64748b; font-size: 0.76rem; margin-top: 2px; }
    .dot { width: 9px; height: 9px; border-radius: 50%; background: #0866c7; margin-top: 6px; flex: 0 0 auto; }
  `,
})
export class PedidoStepperComponent {
  readonly estatus = input.required<EstadoPedido>();
  readonly eventos = input<EventoRastreo[]>([]);

  readonly indiceActual = computed(() => {
    const idx = FLUJO_PASOS.findIndex((p) => p.clave === this.estatus());
    return idx >= 0 ? idx : 0;
  });

  readonly ultimoEvento = computed(() => {
    const lista = this.eventos();
    return lista.length > 0 ? lista[lista.length - 1] : null;
  });

  readonly pasos = computed<PasoVista[]>(() => {
    const idxActual = this.indiceActual();
    const listaEventos = this.eventos();

    return FLUJO_PASOS.map((base, idx) => {
      const coincidencias = listaEventos.filter((e) => e.estadoNuevo === base.clave);
      const ev = coincidencias.length > 0 ? coincidencias[coincidencias.length - 1] : null;
      return {
        ...base,
        completado: idx < idxActual || this.estatus() === 'ENTREGADO',
        activo: idx === idxActual,
        evento: ev,
      };
    });
  });

  etiquetaRol(rol: keyof typeof ETIQUETAS_ROL): string {
    return ETIQUETAS_ROL[rol] ?? rol;
  }
}
