import { RolUsuario } from '../../core/auth/auth.types';

export type EstadoPedido =
  | 'RECIBIDO'
  | 'PREPARANDO'
  | 'LISTO_PARA_RECOGER'
  | 'EN_CAMINO'
  | 'ENTREGADO'
  | 'CANCELADO';

export type MetodoPago = 'EFECTIVO' | 'TRANSFERENCIA' | 'CARGO_CUENTA';

export const ETIQUETAS_ESTADO_PEDIDO: Record<EstadoPedido, string> = {
  RECIBIDO: 'Recibido',
  PREPARANDO: 'Preparando',
  LISTO_PARA_RECOGER: 'Enviar con repartidor',
  EN_CAMINO: 'En camino',
  ENTREGADO: 'Entregado',
  CANCELADO: 'Cancelado',
};

export const ETIQUETAS_METODO_PAGO: Record<MetodoPago, string> = {
  EFECTIVO: 'Efectivo contra entrega',
  TRANSFERENCIA: 'Transferencia bancaria',
  CARGO_CUENTA: 'Cargo a mi cuenta',
};

export interface DetalleLinea {
  id: number;
  productoId: number;
  nombreProducto: string;
  cantidad: number;
  precioUnitario: number;
  importe: number;
}

export interface EventoRastreo {
  id: number;
  estadoAnterior: EstadoPedido | null;
  estadoNuevo: EstadoPedido;
  etiquetaEstado: string;
  actorNombre: string;
  rolActor: RolUsuario;
  fechaHora: string;
  latitud: number | null;
  longitud: number | null;
  comentario: string | null;
}

export interface PedidoResumen {
  id: number;
  tiendaId: number;
  tiendaNombre: string;
  tiendaDireccion: string;
  clienteNombre: string;
  repartidorId: number | null;
  repartidorNombre: string | null;
  estatus: EstadoPedido;
  etiquetaEstatus: string;
  metodoPago: MetodoPago;
  direccionEntrega: string;
  subtotal: number;
  costoEnvio: number;
  propina: number;
  total: number;
  totalArticulos: number;
  fechaCreacion: string;
  fechaEntrega: string | null;
  siguientesEstados: EstadoPedido[];
}

export interface PedidoDetalle {
  id: number;
  tiendaId: number;
  tiendaNombre: string;
  tiendaTelefono: string;
  tiendaDireccion: string;
  tiendaLatitud: number;
  tiendaLongitud: number;
  clienteId: number;
  clienteNombre: string;
  clienteTelefono: string;
  repartidorId: number | null;
  repartidorNombre: string | null;
  repartidorTelefono: string | null;
  estatus: EstadoPedido;
  etiquetaEstatus: string;
  metodoPago: MetodoPago;
  direccionEntrega: string;
  latitudEntrega: number;
  longitudEntrega: number;
  subtotal: number;
  costoEnvio: number;
  propina: number;
  total: number;
  pinEntrega: string | null;
  notasEntrega: string | null;
  fechaCreacion: string;
  fechaActualizacion: string | null;
  fechaEntrega: string | null;
  detalles: DetalleLinea[];
  eventos: EventoRastreo[];
  siguientesEstados: EstadoPedido[];
}

export interface PaginaRespuesta<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
