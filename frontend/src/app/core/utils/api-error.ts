import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from '../models/common.model';

/**
 * Extrae un mensaje legible de una respuesta de error de la API.
 */
export function apiErrorMessage(error: unknown, fallback = 'Ha ocurrido un error'): string {
  if (error instanceof HttpErrorResponse) {
    const body = error.error as ApiError | undefined;
    if (body?.fieldErrors) {
      const first = Object.values(body.fieldErrors)[0];
      if (first) return first;
    }
    if (body?.message) return body.message;
    if (error.status === 0) return 'No se pudo conectar con el servidor';
  }
  return fallback;
}

/**
 * Devuelve el mapa de errores por campo, si existe.
 */
export function apiFieldErrors(error: unknown): Record<string, string> {
  if (error instanceof HttpErrorResponse) {
    const body = error.error as ApiError | undefined;
    return body?.fieldErrors ?? {};
  }
  return {};
}
