import { RolUsuario } from '../../../core/auth/auth.types';

export interface SolicitudRegistro {
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string | null;
  email: string;
  contrasena: string;
  telefono: string;
  rol: RolRegistro;
  tienda: SolicitudTiendaRegistro | null;
}

export type RolRegistro = 'CLIENTE' | 'ADMIN_TIENDA' | 'REPARTIDOR';

export interface SolicitudTiendaRegistro {
  nombre: string;
  telefonoContacto: string;
  direccionTexto: string;
  latitud: number;
  longitud: number;
  horarios: SolicitudHorarioRegistro[];
}

export interface SolicitudHorarioRegistro {
  diaSemana: number;
  horaApertura: string;
  horaCierre: string;
}

export interface RespuestaRegistro {
  id: number;
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string | null;
  email: string;
  rol: RolRegistro;
  mensaje: string;
  verificacionCorreoId: string;
}

export interface VerificacionCorreoPendiente {
  verificacionCorreoId: string;
  email: string;
}

export interface SolicitudAcceso {
  email: string;
  contrasena: string;
}

export interface RespuestaAutenticacion {
  token: string;
  tipo: string;
}

export type { RolUsuario };

