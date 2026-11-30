import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

/** Rutas de autenticación que no deben intentar renovar la sesión. */
const AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/me'];

/**
 * - Si una petición autenticada devuelve 401, intenta renovar el token una vez
 *   y reintenta. Si la renovación falla, limpia la sesión y redirige al login.
 * - Muestra un aviso para errores de servidor o de red.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  // Peticiones a servicios externos (geocodificación): sin gestión de sesión/avisos.
  if (/^https?:\/\//i.test(req.url)) {
    return next(req);
  }

  const isAuthPath = AUTH_PATHS.some((path) => req.url.includes(path));

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !isAuthPath) {
        return auth.refresh().pipe(
          switchMap(() => next(req.clone({ withCredentials: true }))),
          catchError((refreshError) => {
            auth.clearLocalSession();
            if (!router.url.startsWith('/login') && !router.url.startsWith('/register')) {
              router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
            }
            return throwError(() => refreshError);
          })
        );
      }

      if (error.status === 0) {
        toast.error('No se pudo conectar con el servidor. Revisa tu conexión.');
      } else if (error.status >= 500) {
        toast.error('Error del servidor. Inténtalo de nuevo en unos instantes.');
      }

      return throwError(() => error);
    })
  );
};
