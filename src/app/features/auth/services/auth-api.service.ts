import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { tap } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { TokenStorageService } from '../../../core/auth/token-storage.service';
import {
  RespuestaAutenticacion,
  RespuestaRegistro,
  SolicitudAcceso,
  SolicitudRegistro,
} from '../models/auth.models';

@Injectable({
  providedIn: 'root',
})
export class AuthApiService {
  private readonly http = inject(HttpClient);
  private readonly tokenStorage = inject(TokenStorageService);
  private readonly apiUrl = environment.api.baseUrl;
  private readonly endpoints = environment.api.endpoints.autenticacion;

  registrar(solicitud: SolicitudRegistro) {
    return this.http.post<RespuestaRegistro>(
      `${this.apiUrl}${this.endpoints.registro}`,
      solicitud,
    );
  }

  verificarCorreo(verificacionCorreoId: string, codigo: string) {
    return this.http.post<void>(`${this.apiUrl}${this.endpoints.verificarCorreo}`, {
      verificacionCorreoId,
      codigo,
    });
  }

  reenviarCodigo(verificacionCorreoId: string) {
    return this.http.post<void>(`${this.apiUrl}${this.endpoints.reenviarCodigo}`, {
      verificacionCorreoId,
    });
  }

  acceder(solicitud: SolicitudAcceso) {
    return this.http
      .post<RespuestaAutenticacion>(
        `${this.apiUrl}${this.endpoints.acceso}`,
        solicitud,
      )
      .pipe(
        tap((respuesta) => {
          this.tokenStorage.guardar(respuesta.token);
        }),
      );
  }

  cerrarSesion(): void {
    this.tokenStorage.eliminar();
  }
}
