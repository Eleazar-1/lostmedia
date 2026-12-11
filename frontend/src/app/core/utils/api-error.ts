import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from '../models/common.model';

/** Mensajes legibles por código de estado, para cuando el backend no envía uno claro. */
const STATUS_MESSAGES: Record<number, string> = {
  0: 'No se pudo conectar con el servidor. Revisa tu conexión.',
  400: 'Hay datos incorrectos en la solicitud. Revisa los campos.',
  401: 'Correo electrónico o contraseña incorrectos.',
  403: 'No tienes permiso para realizar esta acción.',
  404: 'No se encontró lo que buscabas.',
  409: 'Ese dato ya está en uso.',
  413: 'El archivo es demasiado grande.',
  422: 'Algunos datos no son válidos. Revisa los campos.',
  429: 'Demasiados intentos. Espera un momento e inténtalo de nuevo.',
  500: 'Se ha producido un error en el servidor. Inténtalo de nuevo en unos instantes.',
  502: 'El servidor no está disponible ahora mismo.',
  503: 'El servicio no está disponible ahora mismo.',
  504: 'El servidor ha tardado demasiado en responder.'
};

/**
 * Un texto solo se muestra al usuario si parece una frase normal: descartamos
 * JSON, HTML y trazas técnicas para que nunca se filtre un error "en crudo".
 */
function isHumanReadable(text: string): boolean {
  const t = text.trim();
  if (!t || t.length > 200) return false;
  if (/^[\[{<]/.test(t)) return false;                   // empieza como JSON u HTML
  if (/[{}<>]|"\w+"\s*:/.test(t)) return false;           // llaves, etiquetas o pares "clave":
  if (/\bException\b|\bError:|\bat [\w.$]+\(/.test(t)) return false; // trazas de Java
  return true;
}

/** Devuelve el texto solo si es presentable; si no, null. */
function readable(value: unknown): string | null {
  return typeof value === 'string' && isHumanReadable(value) ? value.trim() : null;
}

/**
 * Extrae un mensaje legible de una respuesta de error de la API.
 * Garantiza que al usuario nunca le llegue JSON crudo ni detalles técnicos.
 */
export function apiErrorMessage(error: unknown, fallback = 'Ha ocurrido un error'): string {
  if (error instanceof HttpErrorResponse) {
    const body = error.error;

    // Cuerpo JSON estructurado del backend: primero el error de campo, luego el mensaje.
    if (body && typeof body === 'object') {
      const api = body as Partial<ApiError>;
      if (api.fieldErrors) {
        const firstFieldError = Object.values(api.fieldErrors).find((m) => readable(m));
        if (firstFieldError) return firstFieldError;
      }
      const msg = readable(api.message);
      if (msg) return msg;
    }

    // Si el cuerpo no es presentable (texto plano, HTML del proxy, etc.),
    // usamos un mensaje según el código de estado en vez de mostrarlo tal cual.
    const byStatus = STATUS_MESSAGES[error.status];
    if (byStatus) return byStatus;
  }
  return fallback;
}

/**
 * Devuelve el mapa de errores por campo, si existe y es válido.
 */
export function apiFieldErrors(error: unknown): Record<string, string> {
  if (error instanceof HttpErrorResponse) {
    const body = error.error;
    if (body && typeof body === 'object') {
      const fieldErrors = (body as Partial<ApiError>).fieldErrors;
      if (fieldErrors && typeof fieldErrors === 'object') {
        return fieldErrors;
      }
    }
  }
  return {};
}
