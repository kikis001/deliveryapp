import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { environment } from '../../../../environments/environment';
import {
  EstadoPedido,
  MetodoPago,
  PedidoDetalle,
} from '../../../shared/models/pedido.models';

export interface PedidoDisponibleReparto {
  id: number;
  estatus: EstadoPedido;
  etiquetaEstatus: string;
  direccionEntrega: string;
  latitudEntrega: number;
  longitudEntrega: number;
  costoEnvio: number;
  propina: number;
  gananciaEstimada: number;
  totalPedido: number;
  metodoPago: MetodoPago;
  totalArticulos: number;
  distanciaRutaKm: number;
  notasEntrega: string | null;
  fechaCreacion: string;
}

export interface TiendaConPedidosReparto {
  tiendaId: number;
  tiendaNombre: string;
  tiendaDireccion: string;
  tiendaTelefono: string;
  tiendaLatitud: number;
  tiendaLongitud: number;
  distanciaCentroKm: number;
  pedidos: PedidoDisponibleReparto[];
}

export interface ResumenGananciasRepartidor {
  entregasCompletadas: number;
  totalEnvios: number;
  totalPropinas: number;
  gananciaTotal: number;
  entregas: {
    pedidoId: number;
    tiendaNombre: string;
    direccionEntrega: string;
    costoEnvio: number;
    propina: number;
    ganancia: number;
    fechaEntrega: string;
  }[];
}

@Injectable({ providedIn: 'root' })
export class RepartoApiService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.api.baseUrl}${environment.api.endpoints.reparto}`;

  listarDisponibles() {
    return this.http.get<TiendaConPedidosReparto[]>(`${this.url}/disponibles`);
  }

  tomarPedido(pedidoId: number) {
    return this.http.post<PedidoDetalle>(`${this.url}/${pedidoId}/tomar`, {});
  }

  listarMias() {
    return this.http.get<PedidoDetalle[]>(`${this.url}/mias`);
  }

  obtenerGanancias() {
    return this.http.get<ResumenGananciasRepartidor>(`${this.url}/ganancias`);
  }
}
