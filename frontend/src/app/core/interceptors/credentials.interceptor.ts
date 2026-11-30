import { HttpInterceptorFn } from '@angular/common/http';

/**
 * Asegura que las peticiones a NUESTRA API envíen las cookies HttpOnly (sesión JWT).
 * Las peticiones a servicios externos (p. ej. geocodificación) se dejan sin credenciales,
 * ya que enviar cookies rompería su CORS.
 */
export const credentialsInterceptor: HttpInterceptorFn = (req, next) => {
  if (/^https?:\/\//i.test(req.url)) {
    return next(req);
  }
  return next(req.clone({ withCredentials: true }));
};
