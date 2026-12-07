import {
  AfterViewInit,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  OnDestroy,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import * as L from 'leaflet';

import { ZonaApiService } from '../../../core/geo/zona-api.service';

@Component({
  selector: 'app-mapa-ruta',
  imports: [MatButtonModule, MatIconModule],
  template: `
    <div class="route-box">
      <div class="route-bar">
        <div class="legend">
          <span class="dot store"></span> {{ origenNombre() }}
          <mat-icon>east</mat-icon>
          <span class="dot dest"></span> {{ destinoEtiqueta() }}
          <strong>({{ distanciaKm() }} km)</strong>
        </div>
        <a mat-stroked-button [href]="enlaceGoogleMaps()" target="_blank" rel="noopener">
          <mat-icon>directions</mat-icon>
          Abrir en Google Maps
        </a>
      </div>
      <div #mapaRuta class="route-canvas" [style.height]="altura()"></div>
    </div>
  `,
  styles: `
    .route-box { border: 1px solid #dce2eb; border-radius: 16px; overflow: hidden; background: #fff; }
    .route-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 14px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; flex-wrap: wrap; }
    .legend { display: inline-flex; align-items: center; gap: 6px; font-size: 0.83rem; color: #1e293b; flex-wrap: wrap; }
    .legend mat-icon { width: 16px; height: 16px; font-size: 16px; color: #64748b; }
    .dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
    .dot.store { background: #0d9488; }
    .dot.dest { background: #dc2626; }
    .route-canvas { width: 100%; z-index: 1; }
  `,
})
export class MapaRutaComponent implements AfterViewInit, OnDestroy {
  private readonly zonaApi = inject(ZonaApiService);
  private readonly contenedor = viewChild.required<ElementRef<HTMLDivElement>>('mapaRuta');

  readonly origenLat = input.required<number>();
  readonly origenLng = input.required<number>();
  readonly origenNombre = input<string>('Tienda');

  readonly destinoLat = input.required<number>();
  readonly destinoLng = input.required<number>();
  readonly destinoEtiqueta = input<string>('Entrega');

  readonly altura = input<string>('260px');

  readonly distanciaKm = computed(() =>
    this.zonaApi.distanciaKm(
      this.origenLat(),
      this.origenLng(),
      this.destinoLat(),
      this.destinoLng(),
    ),
  );

  readonly enlaceGoogleMaps = computed(
    () =>
      `https://www.google.com/maps/dir/?api=1&origin=${this.origenLat()},${this.origenLng()}&destination=${this.destinoLat()},${this.destinoLng()}&travelmode=bicycling`,
  );

  private mapa: L.Map | null = null;
  private capaRuta: L.LayerGroup | null = null;
  private resizeObserver: ResizeObserver | null = null;

  constructor() {
    effect(() => {
      this.origenLat();
      this.origenLng();
      this.destinoLat();
      this.destinoLng();
      if (this.mapa) {
        this.renderizarRuta();
      }
    });
  }

  ngAfterViewInit(): void {
    const elem = this.contenedor().nativeElement;
    this.mapa = L.map(elem, { zoom: 14 });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(this.mapa);

    this.capaRuta = L.layerGroup().addTo(this.mapa);
    this.renderizarRuta();

    this.resizeObserver = new ResizeObserver(() => this.mapa?.invalidateSize());
    this.resizeObserver.observe(elem);
  }

  private renderizarRuta(): void {
    if (!this.mapa || !this.capaRuta) {
      return;
    }
    this.capaRuta.clearLayers();

    const pOrigen: L.LatLngTuple = [this.origenLat(), this.origenLng()];
    const pDestino: L.LatLngTuple = [this.destinoLat(), this.destinoLng()];

    L.marker(pOrigen, { icon: this.crearPin('storefront', 'store') })
      .bindPopup(`<strong>Recoger en:</strong><br>${this.origenNombre()}`)
      .addTo(this.capaRuta);

    L.marker(pDestino, { icon: this.crearPin('flag', 'dest') })
      .bindPopup(`<strong>Entregar en:</strong><br>${this.destinoEtiqueta()}`)
      .addTo(this.capaRuta);

    L.polyline([pOrigen, pDestino], {
      color: '#0866c7',
      weight: 4,
      dashArray: '8, 8',
    }).addTo(this.capaRuta);

    const bounds = L.latLngBounds([pOrigen, pDestino]);
    this.mapa.fitBounds(bounds, { padding: [38, 38], maxZoom: 16 });
  }

  private crearPin(iconoMaterial: string, variante: string): L.DivIcon {
    return L.divIcon({
      className: '',
      html: `<div class="ud-map-pin ud-map-pin--${variante}"><span>${iconoMaterial}</span></div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 34],
      popupAnchor: [0, -30],
    });
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.mapa?.remove();
  }
}
