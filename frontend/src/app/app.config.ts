import {
  APP_INITIALIZER,
  ApplicationConfig,
  provideZoneChangeDetection
} from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { catchError, of } from 'rxjs';
import { firstValueFrom } from 'rxjs';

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
