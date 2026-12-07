import { Injectable } from '@angular/core';

import { esRolUsuario, JwtPayload, SesionUsuario } from './auth.types';

@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  private readonly tokenKey = 'delivery_token';

  guardar(token: string): void {
    localStorage.setItem(this.tokenKey, token);
  }

  obtener(): string | null {
    const token = localStorage.getItem(this.tokenKey);

    if (!token || this.estaExpirado(token)) {
      this.eliminar();
      return null;
    }

    return token;
  }

  eliminar(): void {
    localStorage.removeItem(this.tokenKey);
  }

  tieneTokenValido(): boolean {
    return this.obtener() !== null;
  }

  obtenerSesion(): SesionUsuario | null {
    const token = this.obtener();
    if (!token) {
      return null;
    }

    const payload = this.decodificarPayload(token);
    if (
      !payload ||
      typeof payload.uid !== 'number' ||
      !payload.sub ||
      !esRolUsuario(payload.rol) ||
      typeof payload.exp !== 'number'
    ) {
      this.eliminar();
      return null;
    }

    return {
      id: payload.uid,
      email: payload.sub,
      rol: payload.rol,
      tiendaId:
        typeof payload.tiendaId === 'number' &&
        Number.isSafeInteger(payload.tiendaId) &&
        payload.tiendaId > 0
          ? payload.tiendaId
          : null,
      expiraEn: payload.exp,
    };
  }

  private estaExpirado(token: string): boolean {
    const payload = this.decodificarPayload(token);
    return !payload?.exp || payload.exp * 1000 <= Date.now();
  }

  private decodificarPayload(token: string): JwtPayload | null {
    try {
      const payloadBase64Url = token.split('.')[1];
      if (!payloadBase64Url) {
        return null;
      }

      const payloadBase64 = payloadBase64Url
        .replace(/-/g, '+')
        .replace(/_/g, '/')
        .padEnd(Math.ceil(payloadBase64Url.length / 4) * 4, '=');

      return JSON.parse(atob(payloadBase64)) as JwtPayload;
    } catch {
      return null;
    }
  }
}
