export type RolUsuario =
  | 'CLIENTE'
  | 'ADMIN_TIENDA'
  | 'EMPLEADO'
  | 'REPARTIDOR';

export const ROLES_USUARIO: readonly RolUsuario[] = [
  'CLIENTE',
  'ADMIN_TIENDA',
  'EMPLEADO',
  'REPARTIDOR',
];

export function esRolUsuario(valor: unknown): valor is RolUsuario {
  return ROLES_USUARIO.includes(valor as RolUsuario);
}

export interface SesionUsuario {
  id: number;
  email: string;
  rol: RolUsuario;
  tiendaId: number | null;
  expiraEn: number;
}

export interface JwtPayload {
  uid?: number;
  sub?: string;
  rol?: unknown;
  tiendaId?: number;
  exp?: number;
}
