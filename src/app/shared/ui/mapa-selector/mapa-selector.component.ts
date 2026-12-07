import {
  AfterViewInit,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  OnDestroy,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import * as L from 'leaflet';

import {
  ZONA_FES_ARAGON_DEFAULT,
  ZonaApiService,
  ZonaCobertura,
} from '../../../core/geo/zona-api.service';

export interface SeleccionMapa {
  latitud: number;
  longitud: number;
  dentroDeZona: boolean;
  distanciaKm: number;
}

@Component({
  selector: 'app-mapa-selector',
  imports: [MatButtonModule, MatIconModule],
  template: `
    <div class="map-box">
      <div class="map-toolbar">
        <span class="zone-hint">
          <mat-icon>radar</mat-icon>
          Cobertura {{ zonaActiva().nombre }} ({{ zonaActiva().radioKm }} km)
        </span>
        <button mat-stroked-button type="button" (click)="usarUbicacionActual()">
          <mat-icon>my_location</mat-icon>
          Mi ubicación
        </button>
      </div>

      <div #contenedorMapa class="map-canvas" [style.height]="altura()"></div>

      <div class="map-footer">
        @if (distanciaActual() !== null) {
          <span class="status-pill" [class.fuera]="!dentroDeZona()">
            <mat-icon>{{ dentroDeZona() ? 'check_circle' : 'error' }}</mat-icon>
            {{ dentroDeZona() ? 'Dentro de zona' : 'Fuera del radio permitido' }}
            · {{ distanciaActual() }} km del centro
          </span>
        } @else {
          <span class="helper-text">Haz clic en el mapa o arrastra el marcador para fijar la ubicación.</span>
        }
      </div>
    </div>
  `,
  styles: `
    .map-box { border: 1px solid #dce2eb; border-radius: 16px; overflow: hidden; background: #fff; }
    .map-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; flex-wrap: wrap; }
    .zone-hint { display: inline-flex; align-items: center; gap: 6px; font-size: 0.83rem; font-weight: 600; color: #1e293b; }
    .zone-hint mat-icon { color: #0866c7; width: 18px; height: 18px; font-size: 18px; }
    .map-canvas { width: 100%; z-index: 1; }
    .map-footer { padding: 9px 14px; background: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 0.82rem; }
    .helper-text { color: #64748b; }
    .status-pill { display: inline-flex; align-items: center; gap: 6px; font-weight: 700; color: #15803d; }
    .status-pill.fuera { color: #b91c1c; }
    .status-pill mat-icon { width: 17px; height: 17px; font-size: 17px; }
  `,
})
export class MapaSelectorComponent implements AfterViewInit, OnDestroy {
  private readonly zonaApi = inject(ZonaApiService);
  private readonly contenedor = viewChild.required<ElementRef<HTMLDivElement>>('contenedorMapa');

  readonly latitud = input<number | null>(null);
  readonly longitud = input<number | null>(null);
  readonly altura = input<string>('290px');

  readonly coordenadasSeleccionadas = output<SeleccionMapa>();

  readonly zonaActiva = signal<ZonaCobertura>(ZONA_FES_ARAGON_DEFAULT);
  readonly distanciaActual = signal<number | null>(null);
  readonly dentroDeZona = computed(() => {
    const d = this.distanciaActual();
    return d !== null && d <= this.zonaActiva().radioKm;
  });

  private mapa: L.Map | null = null;
  private marcadorSeleccion: L.Marker | null = null;
  private circuloZona: L.Circle | null = null;
  private marcadorCentro: L.Marker | null = null;
  private resizeObserver: ResizeObserver | null = null;

  constructor() {
    effect(() => {
      const lat = this.latitud();
      const lng = this.longitud();
      if (this.mapa && lat !== null && lng !== null && !Number.isNaN(lat) && !Number.isNaN(lng)) {
        this.colocarMarcador(lat, lng, false);
      }
    });
  }

  ngAfterViewInit(): void {
    this.zonaApi.cargarZona().subscribe((z) => {
      this.zonaActiva.set(z);
      this.inicializarMapa(z);
    });
  }

  usarUbicacionActual(): void {
    if (!navigator.geolocation) {
      return;
    }
    navigator.geolocation.getCurrentPosition((pos) => {
      const lat = Number(pos.coords.latitude.toFixed(6));
      const lng = Number(pos.coords.longitude.toFixed(6));
      this.colocarMarcador(lat, lng, true);
      this.mapa?.setView([lat, lng], 15);
    });
  }

  private inicializarMapa(z: ZonaCobertura): void {
    const elem = this.contenedor().nativeElement;
    const latInicial = this.latitud() ?? z.centroLatitud;
    const lngInicial = this.longitud() ?? z.centroLongitud;

    this.mapa = L.map(elem, { center: [latInicial, lngInicial], zoom: 13 });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(this.mapa);

    this.marcadorCentro = L.marker([z.centroLatitud, z.centroLongitud], {
      icon: this.crearPin('school', 'campus'),
    })
      .addTo(this.mapa)
      .bindPopup(`<strong>${z.nombre}</strong><br>Centro de cobertura (${z.radioKm} km)`);

    this.circuloZona = L.circle([z.centroLatitud, z.centroLongitud], {
      radius: z.radioKm * 1000,
      color: '#0866c7',
      weight: 2,
      fillColor: '#3b82f6',
      fillOpacity: 0.09,
    }).addTo(this.mapa);

    this.mapa.on('click', (ev: L.LeafletMouseEvent) => {
      const lat = Number(ev.latlng.lat.toFixed(6));
      const lng = Number(ev.latlng.lng.toFixed(6));
      this.colocarMarcador(lat, lng, true);
    });

    if (this.latitud() !== null && this.longitud() !== null) {
      this.colocarMarcador(this.latitud()!, this.longitud()!, false);
    }

    this.resizeObserver = new ResizeObserver(() => this.mapa?.invalidateSize());
    this.resizeObserver.observe(elem);
  }

  private colocarMarcador(lat: number, lng: number, emitir: boolean): void {
    if (!this.mapa) {
      return;
    }

    if (!this.marcadorSeleccion) {
      this.marcadorSeleccion = L.marker([lat, lng], {
        draggable: true,
        icon: this.crearPin('place', 'primary'),
      }).addTo(this.mapa);

      this.marcadorSeleccion.on('dragend', () => {
        const pos = this.marcadorSeleccion!.getLatLng();
        const nLat = Number(pos.lat.toFixed(6));
        const nLng = Number(pos.lng.toFixed(6));
        this.actualizarEstadoDistancia(nLat, nLng, true);
      });
    } else {
      this.marcadorSeleccion.setLatLng([lat, lng]);
    }

    this.actualizarEstadoDistancia(lat, lng, emitir);
  }

  private actualizarEstadoDistancia(lat: number, lng: number, emitir: boolean): void {
    const z = this.zonaActiva();
    const dist = this.zonaApi.distanciaKm(z.centroLatitud, z.centroLongitud, lat, lng);
    this.distanciaActual.set(dist);

    if (emitir) {
      this.coordenadasSeleccionadas.emit({
        latitud: lat,
        longitud: lng,
        dentroDeZona: dist <= z.radioKm,
        distanciaKm: dist,
      });
    }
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
    this.marcadorCentro?.remove();
    this.circuloZona?.remove();
    this.mapa?.remove();
  }
}
