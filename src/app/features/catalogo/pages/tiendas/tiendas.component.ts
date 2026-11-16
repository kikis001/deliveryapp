import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { MaterialModule } from '../../../../shared/material/material.module';
import { TiendaResumen } from '../../models/catalogo.models';
import { CatalogoApiService } from '../../services/catalogo-api.service';

@Component({
  selector: 'app-tiendas',
  imports: [MaterialModule, RouterLink],
  templateUrl: './tiendas.component.html',
  styleUrl: './tiendas.component.css',
})
export class TiendasComponent implements OnInit {
  private readonly catalogoApi = inject(CatalogoApiService);

  readonly tiendas = signal<TiendaResumen[]>([]);
  readonly busqueda = signal('');
  readonly cargando = signal(true);
  readonly error = signal(false);

  readonly tiendasFiltradas = computed(() => {
    const termino = this.busqueda().trim().toLowerCase();
    return termino
      ? this.tiendas().filter((tienda) =>
          `${tienda.nombre} ${tienda.direccionTexto}`.toLowerCase().includes(termino),
        )
      : this.tiendas();
  });

  ngOnInit(): void {
    this.cargarTiendas();
  }

  cargarTiendas(): void {
    this.cargando.set(true);
    this.error.set(false);

    this.catalogoApi
      .obtenerTiendasAbiertas()
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (tiendas) => this.tiendas.set(tiendas),
        error: () => this.error.set(true),
      });
  }

  actualizarBusqueda(evento: Event): void {
    this.busqueda.set((evento.target as HTMLInputElement).value);
  }
}
