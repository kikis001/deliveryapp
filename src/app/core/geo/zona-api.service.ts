import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { catchError, Observable, of, tap } from 'rxjs';

import { environment } from '../../../environments/environment';

export interface ZonaCobertura {
  nombre: string;
  centroLatitud: number;
  centroLongitud: number;
  radioKm: number;
}

export const ZONA_FES_ARAGON_DEFAULT: ZonaCobertura = {
  nombre: 'FES Aragón UNAM',
  centroLatitud: 19.474795,
  centroLongitud: -99.045792,
  radioKm: 8.0,
};

@Injectable({ providedIn: 'root' })
export class ZonaApiService {
  private readonly http = inject(HttpClient);
  private readonly zonaCache = signal<ZonaCobertura | null>(null);

  readonly zona = this.zonaCache.asReadonly();

  cargarZona(): Observable<ZonaCobertura> {
    const actual = this.zonaCache();
    if (actual) {
      return of(actual);
    }
    return this.http
      .get<ZonaCobertura>(
        `${environment.api.baseUrl}${environment.api.endpoints.zona}`,
      )
      .pipe(
        tap((z) => this.zonaCache.set(z)),
        catchError(() => {
          this.zonaCache.set(ZONA_FES_ARAGON_DEFAULT);
          return of(ZONA_FES_ARAGON_DEFAULT);
        }),
      );
  }

  distanciaKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const r = 6371.0088;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) ** 2;
    return Number((2 * r * Math.asin(Math.min(1, Math.sqrt(a)))).toFixed(2));
  }
}
