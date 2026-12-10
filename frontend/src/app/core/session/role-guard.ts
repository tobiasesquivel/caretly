import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { Role } from './me';
import { Session } from './session';

export function roleGuard(...roles: Role[]): CanMatchFn {
  return () => {
    const role = inject(Session).role();
    return role !== null && roles.includes(role) ? true : inject(Router).createUrlTree(['/app']);
  };
}
