export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface CatalogOption {
  value: string;
  label: string;
}

export interface ApiMessage {
  message: string;
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  fieldErrors?: Record<string, string>;
}

/** Opción mostrada en una lista de autocompletado. */
export interface AutocompleteOption<T = unknown> {
  /** Texto principal; es lo que se escribe en el campo al elegir la opción. */
  label: string;
  /** Texto secundario opcional (p. ej. provincia y país). */
  detail?: string | null;
  /** Icono de Material Symbols para la opción. */
  icon?: string;
  data: T;
}
