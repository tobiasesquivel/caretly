import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { Session } from './session';

export const signedInGuard: CanMatchFn = (_route, segments) => {
  const session = inject(Session);
  if (session.signedIn()) {
    return true;
  }
  const back = '/' + segments.map((s) => s.path).join('/');
  return inject(Router).createUrlTree(['/ingresar'], { queryParams: { volver: back } });
};
