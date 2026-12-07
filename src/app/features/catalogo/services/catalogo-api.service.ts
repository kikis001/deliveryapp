import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { environment } from '../../../../environments/environment';
import { ProductoResumen, TiendaResumen } from '../models/catalogo.models';

@Injectable({ providedIn: 'root' })
export class CatalogoApiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.api.baseUrl}${environment.api.endpoints.tiendas}`;

  obtenerTiendasAbiertas() {
    return this.http.get<TiendaResumen[]>(this.base);
  }

  obtenerTienda(tiendaId: number) {
    return this.http.get<TiendaResumen>(`${this.base}/${tiendaId}`);
  }

  obtenerProductos(tiendaId: number) {
    return this.http.get<ProductoResumen[]>(`${this.base}/${tiendaId}/productos`);
  }
}
