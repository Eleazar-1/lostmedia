import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

/**
 * Protege las rutas privadas. Si no hay sesión, redirige al login
 * conservando la URL de destino.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  if (auth.isAuthenticated()) {
    return true;
  }

  toast.info('Debes iniciar sesión para continuar.');
  return router.createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url }
  });
};
