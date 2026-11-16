import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { environment } from '../../../../environments/environment';
import { ProductoResumen, TiendaResumen } from '../models/catalogo.models';

@Injectable({ providedIn: 'root' })
export class CatalogoApiService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.api.baseUrl;

  obtenerTiendasAbiertas() {
    return this.http.get<TiendaResumen[]>(`${this.apiUrl}/v1/tiendas`);
  }

  obtenerProductos(tiendaId: number) {
    return this.http.get<ProductoResumen[]>(
      `${this.apiUrl}/v1/tiendas/${tiendaId}/productos`,
    );
  }
}
