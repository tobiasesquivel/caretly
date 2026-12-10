import { inject } from '@angular/core';
import { CanMatchFn } from '@angular/router';
import { Session } from './session';

export const guestGuard: CanMatchFn = () => !inject(Session).signedIn();
