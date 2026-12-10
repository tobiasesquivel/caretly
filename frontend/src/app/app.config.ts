import { provideHttpClient, withFetch, withInterceptors, withXsrfConfiguration } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  Router,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withRouterConfig,
  withViewTransitions,
} from '@angular/router';
import { routes } from './app.routes';
import { Clinic } from './core/clinic/clinic';
import { sessionInterceptor } from './core/http/session-interceptor';
import { prefersReducedMotion } from './core/motion/reduced-motion';
import { Session } from './core/session/session';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(
      withFetch(),
      withInterceptors([sessionInterceptor]),
      withXsrfConfiguration({ cookieName: 'XSRF-TOKEN', headerName: 'X-XSRF-TOKEN' }),
    ),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withRouterConfig({ paramsInheritanceStrategy: 'always' }),
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: ({ transition }) => {
          const router = inject(Router);
          const target = router.getCurrentNavigation()?.finalUrl;
          const samePage = target && router.parseUrl(router.url).root.toString() === target.root.toString();
          if (samePage || prefersReducedMotion()) {
            transition.skipTransition();
          }
          transition.finished.catch(() => undefined);
          transition.ready.catch(() => undefined);
          transition.updateCallbackDone.catch(() => undefined);
        },
      }),
    ),
    provideAppInitializer(async () => {
      const session = inject(Session);
      const clinic = inject(Clinic);
      await Promise.all([session.restore(), clinic.load()]);
    }),
  ],
};
