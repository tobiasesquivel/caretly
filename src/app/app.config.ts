import { ApplicationConfig, provideZoneChangeDetection, inject } from '@angular/core';
import { provideRouter, withViewTransitions, Router } from '@angular/router';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }), 
    provideRouter(
      routes, 
      withViewTransitions({
        onViewTransitionCreated: ({ transition, from, to }) => {
          const router = inject(Router);
          
          // Solo animar transiciones entre rutas principales (auth <-> home)
          // Omitir animaciones para cambios entre rutas hijas dentro de home
          const fromPath = from?.url?.[0]?.path || '';
          const toPath = to?.url?.[0]?.path || '';
          
          // Si ambas rutas son hijas de 'home' o ambas de 'auth', omitir animación
          const currentUrl = router.url;
          const targetUrl = router.getCurrentNavigation()?.finalUrl?.toString() || '';
          
          // Solo animar si cambiamos entre rutas principales (auth <-> home)
          const isMainRouteTransition = 
            (currentUrl.startsWith('/auth') && targetUrl.startsWith('/home')) ||
            (currentUrl.startsWith('/home') && targetUrl.startsWith('/auth'));
          
          if (!isMainRouteTransition) {
            transition.skipTransition();
          }
        }
      })
    )
  ]
};
