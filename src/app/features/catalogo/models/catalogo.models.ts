export interface TiendaResumen {
  id: number;
  nombre: string;
  telefonoContacto: string;
  direccionTexto: string;
  latitud: number;
  longitud: number;
}

export interface ProductoResumen {
  id: number;
  nombre: string;
  descripcion: string | null;
  precioActual: number;
  urlImagen: string | null;
}
