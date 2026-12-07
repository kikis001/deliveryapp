import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { environment } from '../../../../environments/environment';
import { RolUsuario } from '../../../core/auth/auth.types';

export interface PerfilUsuario {
  id: number;
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string | null;
  email: string;
  telefono: string;
  rol: RolUsuario;
  tiendaId: number | null;
}

export interface ActualizarPerfilPayload {
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string | null;
  telefono: string;
}

export interface ResumenSaldo {
  totalCargos: number;
  totalAbonos: number;
  saldoPendiente: number;
  movimientos: {
    id: number;
    pedidoId: number | null;
    monto: number;
    tipoMovimiento: 'CARGO' | 'ABONO';
    descripcion: string | null;
    fechaRegistro: string;
  }[];
}

@Injectable({ providedIn: 'root' })
export class CuentaApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.api.baseUrl;

  obtenerPerfil() {
    return this.http.get<PerfilUsuario>(`${this.base}${environment.api.endpoints.perfil}`);
  }

  actualizarPerfil(payload: ActualizarPerfilPayload) {
    return this.http.put<PerfilUsuario>(
      `${this.base}${environment.api.endpoints.perfil}`,
      payload,
    );
  }

  obtenerResumenSaldo() {
    return this.http.get<ResumenSaldo>(
      `${this.base}${environment.api.endpoints.pagos}/resumen`,
    );
  }

  registrarAbono(monto: number, descripcion: string) {
    return this.http.post<ResumenSaldo>(
      `${this.base}${environment.api.endpoints.pagos}/abonos`,
      { monto, descripcion },
    );
  }
}
