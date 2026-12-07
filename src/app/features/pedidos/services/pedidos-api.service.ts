import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { environment } from '../../../../environments/environment';
import {
  EstadoPedido,
  MetodoPago,
  PaginaRespuesta,
  PedidoDetalle,
  PedidoResumen,
} from '../../../shared/models/pedido.models';

export interface CrearPedidoPayload {
  tiendaId: number;
  direccionId?: number | null;
  direccionEntrega?: string | null;
  latitudEntrega?: number | null;
  longitudEntrega?: number | null;
  metodoPago: MetodoPago;
  propina?: number;
  notasEntrega?: string | null;
  items: { productoId: number; cantidad: number }[];
}

export interface CotizacionEnvio {
  distanciaKm: number;
  costoEnvio: number;
}

export interface CambiarEstadoPayload {
  nuevoEstado: EstadoPedido;
  comentario?: string;
  pinEntrega?: string;
  latitud?: number;
  longitud?: number;
}

@Injectable({ providedIn: 'root' })
export class PedidosApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.api.baseUrl;

  cotizarEnvio(tiendaId: number, latitud: number, longitud: number) {
    const params = new HttpParams()
      .set('tiendaId', tiendaId)
      .set('latitud', latitud)
      .set('longitud', longitud);
    return this.http.get<CotizacionEnvio>(
      `${this.base}${environment.api.endpoints.pedidos}/cotizar-envio`,
      { params },
    );
  }

  crear(payload: CrearPedidoPayload) {
    return this.http.post<PedidoDetalle>(
      `${this.base}${environment.api.endpoints.pedidos}`,
      payload,
    );
  }

  listarMios(page = 0, size = 15) {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PaginaRespuesta<PedidoResumen>>(
      `${this.base}${environment.api.endpoints.pedidos}/mios`,
      { params },
    );
  }

  obtenerDetalle(pedidoId: number) {
    return this.http.get<PedidoDetalle>(
      `${this.base}${environment.api.endpoints.pedidos}/${pedidoId}`,
    );
  }

  cambiarEstado(pedidoId: number, payload: CambiarEstadoPayload) {
    return this.http.patch<PedidoDetalle>(
      `${this.base}${environment.api.endpoints.pedidos}/${pedidoId}/estado`,
      payload,
    );
  }

  cancelar(pedidoId: number, motivo?: string) {
    return this.http.patch<PedidoDetalle>(
      `${this.base}${environment.api.endpoints.pedidos}/${pedidoId}/cancelar`,
      { motivo },
    );
  }

  listarPorTienda(tiendaId: number, estado?: EstadoPedido | null) {
    let params = new HttpParams();
    if (estado) {
      params = params.set('estado', estado);
    }
    return this.http.get<PedidoResumen[]>(
      `${this.base}${environment.api.endpoints.tiendas}/${tiendaId}/pedidos`,
      { params },
    );
  }
}
