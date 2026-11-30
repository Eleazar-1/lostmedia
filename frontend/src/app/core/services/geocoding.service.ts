import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { CitySuggestion, ReverseResult } from '../models/geo.model';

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

  private readonly placeValues = new Set([
    'city', 'town', 'village', 'municipality', 'hamlet', 'locality'
  ]);

  /** Sugerencias de ciudades/pueblos al escribir. */
  searchCities(query: string): Observable<CitySuggestion[]> {
    const q = query.trim();
    if (q.length < 2) {
      return of([]);
    }
    // Photon no admite lang=es; sin 'lang' ya devuelve los nombres locales (en España, en español).
    // 'osm_tag=place' limita a localidades (ciudades, pueblos, aldeas…).
    const params = new HttpParams()
      .set('q', q)
      .set('osm_tag', 'place')
      .set('limit', '8');

    return this.http.get<any>(this.searchUrl, { params }).pipe(
      map((res) => this.mapFeatures(res)),
      catchError(() => of([]))
    );
  }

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

  private mapFeatures(res: any): CitySuggestion[] {
    const features: any[] = res?.features ?? [];
    return features
      .filter((f) => {
        const p = f.properties ?? {};
        return p.osm_key === 'place' && this.placeValues.has(p.osm_value);
      })
      .map((f) => {
        const p = f.properties ?? {};
        const [lon, lat] = f.geometry?.coordinates ?? [null, null];
        return {
          name: p.name,
          province: p.state || p.county || null,
          country: p.country || null,
          lat,
          lon
        } as CitySuggestion;
      })
      .filter((c) => c.name && c.lat != null && c.lon != null);
  }
}
