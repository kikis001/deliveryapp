import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import {
  EstadoPedido,
  ETIQUETAS_ESTADO_PEDIDO,
} from '../../models/pedido.models';

@Component({
  selector: 'app-estado-pedido-chip',
  imports: [MatIconModule],
  template: `
    <span class="chip" [class]="'chip chip--' + estado().toLowerCase()">
      <mat-icon>{{ icono() }}</mat-icon>
      {{ etiqueta() }}
    </span>
  `,
  styles: `
    .chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 11px;
      border-radius: 999px;
      font-size: 0.76rem;
      font-weight: 700;
      white-space: nowrap;
    }
    .chip mat-icon {
      width: 15px;
      height: 15px;
      font-size: 15px;
    }
    .chip--recibido { background: #e0f2fe; color: #0369a1; }
    .chip--preparando { background: #fef3c7; color: #b45309; }
    .chip--listo_para_recoger { background: #ede9fe; color: #6d28d9; }
    .chip--en_camino { background: #dbeafe; color: #1d4ed8; }
    .chip--entregado { background: #dcfce7; color: #15803d; }
    .chip--cancelado { background: #fee2e2; color: #b91c1c; }
  `,
})
export class EstadoPedidoChipComponent {
  readonly estado = input.required<EstadoPedido>();

  readonly etiqueta = computed(
    () => ETIQUETAS_ESTADO_PEDIDO[this.estado()] ?? this.estado(),
  );

  readonly icono = computed(() => {
    switch (this.estado()) {
      case 'RECIBIDO':
        return 'receipt';
      case 'PREPARANDO':
        return 'soup_kitchen';
      case 'LISTO_PARA_RECOGER':
        return 'inventory';
      case 'EN_CAMINO':
        return 'delivery_dining';
      case 'ENTREGADO':
        return 'task_alt';
      case 'CANCELADO':
        return 'cancel';
    }
  });
}
