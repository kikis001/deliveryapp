export interface TiendaResumen {
  id: number;
  nombre: string;
  telefonoContacto: string;
  direccionTexto: string;
  latitud: number;
  longitud: number;
  activa?: boolean;
  distanciaCentroKm?: number;
}

export interface ProductoResumen {
  id: number;
  tiendaId?: number;
  nombre: string;
  descripcion: string | null;
  precioActual: number;
  stock: number;
  urlImagen: string | null;
  activo?: boolean;
}
