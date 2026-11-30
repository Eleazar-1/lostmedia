import {
  AfterViewInit, Component, ElementRef, Input, NgZone, OnChanges, OnDestroy, SimpleChanges, ViewChild, inject
} from '@angular/core';
import { Router } from '@angular/router';
import * as L from 'leaflet';
import { ItemSummary } from '../../core/models/item.model';
import { categoryIcon } from '../../core/utils/category-icon';

/**
 * Mapa con los resultados de la búsqueda. Cada publicación es un marcador con el icono
 * de su categoría: verde si es un objeto encontrado y naranja si es uno perdido.
 * Si se busca alrededor de un punto, se dibuja el círculo del radio.
 */
@Component({
  selector: 'app-results-map',
  standalone: true,
  template: `
    <div class="results-map" #mapEl></div>
    @if (withoutLocation > 0) {
      <p class="results-map__note">
        {{ withoutLocation }} publicación(es) no tienen ubicación en el mapa y no se muestran aquí.
      </p>
    }
  `,
  styles: [`
    :host { display: block; margin-top: 18px; }
    .results-map {
      width: 100%;
      height: min(70vh, 620px);
      border-radius: var(--radius-lg);
      overflow: hidden;
      border: 1px solid var(--color-border);
      z-index: 0;
    }
    .results-map__note { font-size: 0.85rem; color: var(--color-text-muted); margin-top: 8px; }
    :host ::ng-deep .rm-pin {
      width: 38px; height: 38px;
      display: flex; align-items: center; justify-content: center;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      background: #0d9488;
      border: 3px solid #fff;
      box-shadow: 0 3px 8px rgba(0, 0, 0, 0.35);
    }
    :host ::ng-deep .rm-pin--lost { background: #ea580c; }
    :host ::ng-deep .rm-pin span { transform: rotate(45deg); color: #fff; font-size: 19px; }
    :host ::ng-deep .rm-popup { font-family: var(--font-sans); min-width: 170px; }
    :host ::ng-deep .rm-popup strong { display: block; font-size: 0.95rem; margin: 2px 0; }
    :host ::ng-deep .rm-popup__type { font-size: 0.72rem; font-weight: 700; text-transform: uppercase; color: #0f766e; }
    :host ::ng-deep .rm-popup__type--lost { color: #c2410c; }
    :host ::ng-deep .rm-popup button {
      margin-top: 8px; padding: 6px 10px; border: none; border-radius: 8px;
      background: #0d9488; color: #fff; font-weight: 600; cursor: pointer; font-family: inherit;
    }
  `]
})
export class ResultsMapComponent implements AfterViewInit, OnChanges, OnDestroy {
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);

  @ViewChild('mapEl') mapEl!: ElementRef<HTMLDivElement>;

  @Input({ required: true }) items: ItemSummary[] = [];
  /** Centro y radio de la búsqueda por distancia (opcional). */
  @Input() center: { lat: number; lng: number } | null = null;
  @Input() radiusKm: number | null = null;

  withoutLocation = 0;

  private map?: L.Map;
  private layer = L.layerGroup();

  ngAfterViewInit(): void {
    this.map = L.map(this.mapEl.nativeElement, {
      center: [40.2, -3.7], // España
      zoom: 6,
      scrollWheelZoom: true
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(this.map);
    this.layer.addTo(this.map);
    this.render();
    setTimeout(() => this.map?.invalidateSize(), 60);
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Solo se redibuja si cambian de verdad los datos (no por recibir un objeto igual).
    const c = changes['center'];
    const centerChanged = !!c && (c.previousValue?.lat !== c.currentValue?.lat
      || c.previousValue?.lng !== c.currentValue?.lng);
    if (!changes['items'] && !changes['radiusKm'] && !centerChanged) return;

    this.withoutLocation = this.items.filter((i) => i.latitude == null || i.longitude == null).length;
    this.render();
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }

  private render(): void {
    if (!this.map) return;
    this.layer.clearLayers();
    const bounds: L.LatLngExpression[] = [];

    const located = this.items.filter((i) => i.latitude != null && i.longitude != null);

    for (const item of located) {
      const pos: L.LatLngExpression = [item.latitude!, item.longitude!];
      bounds.push(pos);
      L.marker(pos, { icon: this.pin(item), title: item.title })
        .bindPopup(() => this.popup(item))
        .addTo(this.layer);
    }

    if (this.center && this.radiusKm) {
      const circle = L.circle([this.center.lat, this.center.lng], {
        radius: this.radiusKm * 1000,
        color: '#0d9488',
        weight: 2,
        fillOpacity: 0.06
      }).addTo(this.layer);
      this.map.fitBounds(circle.getBounds(), { padding: [20, 20] });
    } else if (bounds.length > 0) {
      this.map.fitBounds(L.latLngBounds(bounds), { padding: [40, 40], maxZoom: 14 });
    }
  }

  private pin(item: ItemSummary): L.DivIcon {
    const lost = item.type === 'LOST';
    return L.divIcon({
      className: '',
      html: `<div class="rm-pin ${lost ? 'rm-pin--lost' : ''}">
               <span class="material-symbols-outlined">${categoryIcon(item.category)}</span>
             </div>`,
      iconSize: [38, 38],
      iconAnchor: [4, 38],
      popupAnchor: [15, -36]
    });
  }

  /** Contenido del globo: se construye con nodos DOM (sin innerHTML) para no inyectar texto del usuario. */
  private popup(item: ItemSummary): HTMLElement {
    const lost = item.type === 'LOST';
    const box = document.createElement('div');
    box.className = 'rm-popup';

    const type = document.createElement('span');
    type.className = 'rm-popup__type' + (lost ? ' rm-popup__type--lost' : '');
    type.textContent = lost ? 'Se busca · perdido' : 'Encontrado';

    const title = document.createElement('strong');
    title.textContent = item.title;

    const place = document.createElement('div');
    place.textContent = `${item.city} · ${item.categoryLabel}`;

    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Ver detalle';
    button.addEventListener('click', () =>
      this.zone.run(() => this.router.navigate(['/items', item.id])));

    box.append(type, title, place, button);
    return box;
  }
}
