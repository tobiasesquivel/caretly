import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { I18n } from '../i18n/i18n';
import { Toaster } from '../toast/toaster';

export const loadErrorInterceptor: HttpInterceptorFn = (request, next) => {
  if (request.method !== 'GET' || request.responseType !== 'json') {
    return next(request);
  }
  const toaster = inject(Toaster);
  const i18n = inject(I18n);
  return next(request).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && (error.status === 0 || error.status >= 500)) {
        const message = i18n.t(
          error.status === 0 ? 'errors.Network.Offline' : 'errors.Server.Error',
        );
        if (!toaster.toasts().some((toast) => toast.message === message)) {
          toaster.error(message, {
            actionLabel: i18n.t('common.retry'),
            action: () => location.reload(),
            duration: 8000,
          });
        }
      }
      return throwError(() => error);
    }),
  );
};
