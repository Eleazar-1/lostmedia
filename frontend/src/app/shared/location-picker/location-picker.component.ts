import {
  AfterViewInit, Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy,
  Output, SimpleChanges, ViewChild, inject
} from '@angular/core';
import * as L from 'leaflet';
import { GeocodingService } from '../../core/services/geocoding.service';
import { LatLng, ReverseResult } from '../../core/models/geo.model';
import { defaultMarkerIcon } from '../../core/utils/leaflet-icon';

/**
 * Mapa interactivo para marcar el punto exacto donde se encontró el objeto.
 * Al hacer clic coloca un marcador, emite las coordenadas y resuelve ciudad/provincia.
 */
@Component({
  selector: 'app-location-picker',
  standalone: true,
  template: `
    <div class="map" #mapEl></div>
    <p class="map-hint muted">
      <span class="material-symbols-outlined">touch_app</span>
      Haz clic en el mapa para marcar el lugar exacto (ciudad, zona o pueblo).
    </p>
  `,
  styles: [`
    :host { display: block; }
    .map {
      width: 100%;
      height: 320px;
      border-radius: var(--radius-md);
      overflow: hidden;
      border: 1px solid var(--color-border);
      z-index: 0;
    }
    .map-hint { display: flex; align-items: center; gap: 6px; font-size: 0.82rem; margin: 8px 0 0; }
    .map-hint .material-symbols-outlined { font-size: 18px; color: var(--color-primary); }
  `]
})
export class LocationPickerComponent implements AfterViewInit, OnChanges, OnDestroy {
  private readonly geo = inject(GeocodingService);

  @ViewChild('mapEl') mapEl!: ElementRef<HTMLDivElement>;

  @Input() lat: number | null = null;
  @Input() lng: number | null = null;
  /** Cambiar este valor (nuevo objeto) recentra el mapa, p. ej. al elegir una ciudad. */
  @Input() flyTo: LatLng | null = null;

  @Output() locationChange = new EventEmitter<LatLng>();
  @Output() reverse = new EventEmitter<ReverseResult>();

  private map?: L.Map;
  private marker?: L.Marker;

  ngAfterViewInit(): void {
    const hasPoint = this.lat != null && this.lng != null;
    const center: L.LatLngExpression = hasPoint ? [this.lat!, this.lng!] : [40.2, -3.7];
    this.map = L.map(this.mapEl.nativeElement, { center, zoom: hasPoint ? 15 : 5 });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(this.map);

    if (hasPoint) {
      this.setMarker(this.lat!, this.lng!);
    }

    this.map.on('click', (e: L.LeafletMouseEvent) => this.pick(e.latlng.lat, e.latlng.lng));
    setTimeout(() => this.map?.invalidateSize(), 60);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['flyTo'] && this.flyTo && this.map) {
      this.map.setView([this.flyTo.lat, this.flyTo.lng], 14);
      this.setMarker(this.flyTo.lat, this.flyTo.lng);
      this.locationChange.emit({ lat: this.flyTo.lat, lng: this.flyTo.lng });
    }
  }

  private pick(lat: number, lng: number): void {
    this.setMarker(lat, lng);
    this.locationChange.emit({ lat, lng });
    this.geo.reverse(lat, lng).subscribe((r) => this.reverse.emit(r));
  }

  private setMarker(lat: number, lng: number): void {
    if (this.marker) {
      this.marker.setLatLng([lat, lng]);
    } else {
      this.marker = L.marker([lat, lng], { icon: defaultMarkerIcon, draggable: true })
        .addTo(this.map!);
      this.marker.on('dragend', () => {
        const pos = this.marker!.getLatLng();
        this.locationChange.emit({ lat: pos.lat, lng: pos.lng });
        this.geo.reverse(pos.lat, pos.lng).subscribe((r) => this.reverse.emit(r));
      });
    }
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }
}
