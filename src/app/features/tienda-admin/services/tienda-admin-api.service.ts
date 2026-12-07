import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { environment } from '../../../../environments/environment';
import { EstadoPedido } from '../../../shared/models/pedido.models';
import { ProductoResumen } from '../../catalogo/models/catalogo.models';

export interface HorarioTiendaItem {
  id?: number;
  diaSemana: number;
  horaApertura: string;
  horaCierre: string;
}

export interface TiendaDetalle {
  id: number;
  nombre: string;
  telefonoContacto: string;
  direccionTexto: string;
  latitud: number;
  longitud: number;
  activa: boolean;
  distanciaCentroKm: number;
  horarios: HorarioTiendaItem[];
}

export interface ActualizarTiendaPayload {
  nombre: string;
  telefonoContacto: string;
  direccionTexto: string;
  latitud: number;
  longitud: number;
  activa: boolean;
}

export interface GuardarProductoPayload {
  nombre: string;
  descripcion: string | null;
  precioActual: number;
  stock: number;
  urlImagen: string | null;
  activo: boolean;
}

export interface EmpleadoItem {
  id: number;
  usuarioId: number;
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string | null;
  email: string;
  telefono: string;
  activo: boolean;
}

export interface CrearEmpleadoPayload {
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string | null;
  email: string;
  telefono: string;
  contrasena: string;
}

export interface ReporteTiendaResumen {
  tiendaId: number;
  tiendaNombre: string;
  tiendaDireccion: string;
  desde: string;
  hasta: string;
  generadoEn: string;
  totalPedidos: number;
  pedidosEntregados: number;
  pedidosCancelados: number;
  ventasProductos: number;
  totalEnvios: number;
  facturacionEntregada: number;
  ticketPromedio: number;
  minutosPromedioPreparacion: number;
  minutosPromedioEntregaTotal: number;
  ventasPorDia: {
    fecha: string;
    pedidosEntregados: number;
    subtotalProductos: number;
    totalFacturado: number;
  }[];
  topProductos: {
    productoId: number;
    nombreProducto: string;
    unidadesVendidas: number;
    ingresoGenerado: number;
  }[];
  pedidosPorEstado: {
    estado: EstadoPedido;
    etiqueta: string;
    cantidad: number;
  }[];
  desempenoRepartidores: {
    repartidorNombre: string;
    entregasCompletadas: number;
    montoEntregado: number;
  }[];
}

@Injectable({ providedIn: 'root' })
export class TiendaAdminApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.api.baseUrl;

  obtenerMiTienda() {
    return this.http.get<TiendaDetalle>(
      `${this.base}${environment.api.endpoints.tiendas}/mia`,
    );
  }

  actualizarMiTienda(payload: ActualizarTiendaPayload) {
    return this.http.put<TiendaDetalle>(
      `${this.base}${environment.api.endpoints.tiendas}/mia`,
      payload,
    );
  }

  obtenerHorarios(tiendaId: number) {
    return this.http.get<HorarioTiendaItem[]>(
      `${this.base}${environment.api.endpoints.tiendas}/${tiendaId}/horarios`,
    );
  }

  reemplazarHorarios(tiendaId: number, horarios: HorarioTiendaItem[]) {
    return this.http.put<HorarioTiendaItem[]>(
      `${this.base}${environment.api.endpoints.tiendas}/${tiendaId}/horarios`,
      horarios,
    );
  }

  listarProductosGestion(tiendaId: number) {
    return this.http.get<ProductoResumen[]>(
      `${this.base}${environment.api.endpoints.tiendas}/${tiendaId}/productos`,
      { params: new HttpParams().set('gestion', true) },
    );
  }

  crearProducto(tiendaId: number, payload: GuardarProductoPayload) {
    return this.http.post<ProductoResumen>(
      `${this.base}${environment.api.endpoints.tiendas}/${tiendaId}/productos`,
      payload,
    );
  }

  subirImagenProducto(archivo: File) {
    const formData = new FormData();
    formData.append('archivo', archivo);
    return this.http.post<{ url: string; nombreArchivo: string }>(
      `${this.base}${environment.api.endpoints.archivos}/imagenes`,
      formData,
    );
  }

  actualizarProducto(productoId: number, payload: GuardarProductoPayload) {
    return this.http.put<ProductoResumen>(
      `${this.base}${environment.api.endpoints.productos}/${productoId}`,
      payload,
    );
  }

  cambiarDisponibilidadProducto(productoId: number, activo: boolean) {
    return this.http.patch<ProductoResumen>(
      `${this.base}${environment.api.endpoints.productos}/${productoId}/disponibilidad`,
      { activo },
    );
  }

  actualizarStockProducto(productoId: number, stock: number) {
    return this.http.patch<ProductoResumen>(
      `${this.base}${environment.api.endpoints.productos}/${productoId}/stock`,
      { stock },
    );
  }

  listarEmpleados(tiendaId: number) {
    return this.http.get<EmpleadoItem[]>(
      `${this.base}${environment.api.endpoints.tiendas}/${tiendaId}/empleados`,
    );
  }

  crearEmpleado(tiendaId: number, payload: CrearEmpleadoPayload) {
    return this.http.post<EmpleadoItem>(
      `${this.base}${environment.api.endpoints.tiendas}/${tiendaId}/empleados`,
      payload,
    );
  }

  cambiarEstadoEmpleado(empleadoId: number, activo: boolean) {
    return this.http.patch<EmpleadoItem>(
      `${this.base}${environment.api.endpoints.empleados}/${empleadoId}/estado`,
      { activo },
    );
  }

  obtenerResumenReporte(tiendaId: number, desde?: string, hasta?: string) {
    let params = new HttpParams();
    if (desde) params = params.set('desde', desde);
    if (hasta) params = params.set('hasta', hasta);
    return this.http.get<ReporteTiendaResumen>(
      `${this.base}${environment.api.endpoints.tiendas}/${tiendaId}/reportes/resumen`,
      { params },
    );
  }

  descargarReporte(
    tiendaId: number,
    formato: 'pdf' | 'xlsx' | 'docx',
    desde?: string,
    hasta?: string,
  ) {
    let params = new HttpParams().set('formato', formato);
    if (desde) params = params.set('desde', desde);
    if (hasta) params = params.set('hasta', hasta);
    return this.http.get(
      `${this.base}${environment.api.endpoints.tiendas}/${tiendaId}/reportes`,
      { params, observe: 'response', responseType: 'blob' },
    );
  }

  guardarBlobComoArchivo(res: HttpResponse<Blob>, fallbackNombre: string): void {
    const blob = res.body;
    if (!blob) return;
    const disp = res.headers.get('content-disposition') ?? '';
    const match = /filename="?([^"]+)"?/i.exec(disp);
    const nombre = match?.[1] ?? fallbackNombre;
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    enlace.click();
    URL.revokeObjectURL(url);
  }
}
