import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { environment } from '../../../../environments/environment';

export interface DireccionUsuarioItem {
  id: number;
  alias: string;
  direccionTexto: string;
  latitud: number;
  longitud: number;
  esPrincipal: boolean;
  distanciaCentroKm: number;
}

export interface GuardarDireccionPayload {
  alias: string;
  direccionTexto: string;
  latitud: number;
  longitud: number;
  esPrincipal?: boolean;
}

@Injectable({ providedIn: 'root' })
export class DireccionesApiService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.api.baseUrl}${environment.api.endpoints.direcciones}`;

  listar() {
    return this.http.get<DireccionUsuarioItem[]>(this.url);
  }

  crear(payload: GuardarDireccionPayload) {
    return this.http.post<DireccionUsuarioItem>(this.url, payload);
  }

  actualizar(id: number, payload: GuardarDireccionPayload) {
    return this.http.put<DireccionUsuarioItem>(`${this.url}/${id}`, payload);
  }

  marcarPrincipal(id: number) {
    return this.http.patch<DireccionUsuarioItem>(`${this.url}/${id}/principal`, {});
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
