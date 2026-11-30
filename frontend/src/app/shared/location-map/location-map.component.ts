import {
  AfterViewInit, Component, ElementRef, Input, OnDestroy, ViewChild
} from '@angular/core';
import * as L from 'leaflet';
import { defaultMarkerIcon } from '../../core/utils/leaflet-icon';

/**
 * Mapa de solo lectura que muestra la ubicación de un objeto.
 */
@Component({
  selector: 'app-location-map',
  standalone: true,
  template: `<div class="map" #mapEl></div>`,
  styles: [`
    :host { display: block; }
    .map {
      width: 100%;
      height: 280px;
      border-radius: var(--radius-md);
      overflow: hidden;
      border: 1px solid var(--color-border);
      z-index: 0;
    }
  `]
})
export class LocationMapComponent implements AfterViewInit, OnDestroy {
  @ViewChild('mapEl') mapEl!: ElementRef<HTMLDivElement>;

  @Input({ required: true }) lat!: number;
  @Input({ required: true }) lng!: number;
  @Input() label = '';

  private map?: L.Map;

  ngAfterViewInit(): void {
    this.map = L.map(this.mapEl.nativeElement, {
      center: [this.lat, this.lng],
      zoom: 15,
      scrollWheelZoom: false
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(this.map);

    const marker = L.marker([this.lat, this.lng], { icon: defaultMarkerIcon }).addTo(this.map);
    if (this.label) {
      marker.bindPopup(this.label);
    }
    setTimeout(() => this.map?.invalidateSize(), 60);
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }
}
