import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { CitySuggestion, ReverseResult } from '../models/geo.model';
import { AutocompleteOption } from '../models/common.model';

/**
 * Geocodificación mediante Photon (OpenStreetMap / Komoot), gratuito y sin clave.
 * Se usa para el autocompletado de ciudades y para obtener la ciudad/provincia
 * a partir de un punto marcado en el mapa.
 *
 * Son llamadas a un servicio externo: no se envían cookies ni datos del usuario.
 */
@Injectable({ providedIn: 'root' })
export class GeocodingService {
  private readonly http = inject(HttpClient);
  private readonly searchUrl = 'https://photon.komoot.io/api/';
  private readonly reverseUrl = 'https://photon.komoot.io/reverse';

  /** Rectángulo que cubre España (península, Baleares, Canarias, Ceuta y Melilla). */
  private readonly spainBbox = '-18.5,27.4,4.6,44.0';

  /** Tipos de localidad que se sugieren, de más a menos importante. */
  private readonly placeTypes = ['city', 'town', 'municipality', 'village'];

  /** Sugerencias de ciudades/pueblos de España al escribir. */
  searchCities(query: string): Observable<CitySuggestion[]> {
    const q = query.trim();
    if (q.length < 2) {
      return of([]);
    }
    // Photon no admite lang=es; sin 'lang' ya devuelve los nombres locales (en España, en español).
    // Se pide solo localidades dentro de España y bastantes resultados, porque el orden de
    // Photon no prioriza las ciudades grandes: se reordenan después en mapFeatures().
    let params = new HttpParams()
      .set('q', q)
      .set('bbox', this.spainBbox)
      .set('limit', '30');
    for (const type of this.placeTypes) {
      params = params.append('osm_tag', `place:${type}`);
    }

    return this.http.get<any>(this.searchUrl, { params }).pipe(
      map((res) => this.mapFeatures(res, q)),
      catchError(() => of([]))
    );
  }

  /** Las sugerencias de ciudades en el formato de la lista de autocompletado. */
  readonly cityOptions = (query: string): Observable<AutocompleteOption<CitySuggestion>[]> =>
    this.searchCities(query).pipe(
      map((list) => list.map((c) => ({
        label: c.name,
        detail: c.province,
        icon: 'location_on',
        data: c
      })))
    );

  /** Ciudad y provincia a partir de unas coordenadas. */
  reverse(lat: number, lon: number): Observable<ReverseResult> {
    const params = new HttpParams()
      .set('lat', lat.toString())
      .set('lon', lon.toString());

    return this.http.get<any>(this.reverseUrl, { params }).pipe(
      map((res) => {
        const p = res?.features?.[0]?.properties ?? {};
        return {
          city: p.city || p.name || p.town || p.village || p.locality || null,
          province: p.state || p.county || null
        } as ReverseResult;
      }),
      catchError(() => of({ city: null, province: null }))
    );
  }

  private mapFeatures(res: any, query: string): CitySuggestion[] {
    const q = normalize(query);
    const seen = new Set<string>();
    const features: any[] = res?.features ?? [];

    return features
      .map((f, index) => {
        const p = f.properties ?? {};
        const [lon, lat] = f.geometry?.coordinates ?? [null, null];
        return {
          index,
          type: this.placeTypes.indexOf(p.osm_value),
          country: p.countrycode,
          city: {
            name: p.name,
            province: p.state || p.county || null,
            country: p.country || null,
            lat,
            lon
          } as CitySuggestion
        };
      })
      .filter((r) => r.country === 'ES' && r.type >= 0
        && r.city.name && r.city.lat != null && r.city.lon != null)
      // Primero lo que mejor coincide con lo escrito, después las localidades más grandes.
      .sort((a, b) =>
        matchRank(a.city.name, q) - matchRank(b.city.name, q)
        || a.type - b.type
        || a.index - b.index)
      // Photon puede devolver la misma localidad dos veces (como ciudad y como municipio).
      .filter((r) => {
        const key = normalize(r.city.name) + '|' + normalize(r.city.province ?? '');
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 8)
      .map((r) => r.city);
  }
}

/** Minúsculas y sin tildes, para comparar textos. */
function normalize(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

/**
 * 0 si el nombre empieza por lo escrito, 1 si alguna de sus palabras empieza por ello
 * (p. ej. "Alacant / Alicante" con "alic"), 2 en otro caso.
 */
function matchRank(name: string, q: string): number {
  const n = normalize(name);
  if (n.startsWith(q)) return 0;
  if (n.split(/[\s/'-]+/).some((w) => w.startsWith(q))) return 1;
  return 2;
}
