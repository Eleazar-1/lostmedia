import {
  APP_INITIALIZER,
  ApplicationConfig,
  LOCALE_ID,
  provideZoneChangeDetection
} from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { catchError, of } from 'rxjs';
import { firstValueFrom } from 'rxjs';
import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';

// Fechas en español en toda la app (p. ej. "26 noviembre 2026")
registerLocaleData(localeEs);

import { routes } from './app.routes';
import { credentialsInterceptor } from './core/interceptors/credentials.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { AuthService } from './core/services/auth.service';
import { MessageService } from './core/services/message.service';

/**
 * Comprueba la sesión antes de arrancar la aplicación para que los guards
 * dispongan del estado de autenticación.
 */
function initSession(auth: AuthService, messages: MessageService) {
  return () =>
    firstValueFrom(
      auth.loadSession().pipe(catchError(() => of(null)))
    ).then(() => {
      if (auth.isAuthenticated()) {
        messages.refreshUnread();
      }
    });
}

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: LOCALE_ID, useValue: 'es' },
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(
      routes,
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' })
    ),
    provideHttpClient(
      withFetch(),
      withInterceptors([credentialsInterceptor, errorInterceptor])
    ),
    provideAnimations(),
    {
      provide: APP_INITIALIZER,
      useFactory: initSession,
      deps: [AuthService, MessageService],
      multi: true
    }
  ]
};
