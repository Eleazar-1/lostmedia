export interface CitySuggestion {
  name: string;
  province: string | null;
  country: string | null;
  lat: number;
  lon: number;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface ReverseResult {
  city: string | null;
  province: string | null;
}
