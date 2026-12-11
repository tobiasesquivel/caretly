import {
  provideHttpClient,
  withFetch,
  withInterceptors,
  withXsrfConfiguration,
} from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  Router,
  UrlTree,
  PreloadAllModules,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withPreloading,
  withRouterConfig,
  withViewTransitions,
} from '@angular/router';
import { routes } from './app.routes';
import { Clinic } from './core/clinic/clinic';
import { loadErrorInterceptor } from './core/http/load-error-interceptor';
import { sessionInterceptor } from './core/http/session-interceptor';
import { prefersReducedMotion } from './core/motion/reduced-motion';
import { SharedElements } from './core/motion/shared-elements';
import { Session } from './core/session/session';
import { sectionsOwner } from './layout/sections-owner';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(
      withFetch(),
      withInterceptors([sessionInterceptor, loadErrorInterceptor]),
      withXsrfConfiguration({ cookieName: 'XSRF-TOKEN', headerName: 'X-XSRF-TOKEN' }),
    ),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withPreloading(PreloadAllModules),
      withRouterConfig({ paramsInheritanceStrategy: 'always' }),
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: ({ transition, from, to }) => {
          const router = inject(Router);
          const target = router.getCurrentNavigation()?.finalUrl;
          const path = (url: UrlTree) => '/' + (url.root.children['primary']?.toString() ?? '');
          const current = path(router.parseUrl(router.url));
          const samePage = !!target && current === path(target);
          const sameSections = !!sectionsOwner(from) && sectionsOwner(from) === sectionsOwner(to);
          if (samePage || sameSections || prefersReducedMotion()) {
            transition.skipTransition();
          } else if (target) {
            inject(SharedElements).start(transition, current, path(target));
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
