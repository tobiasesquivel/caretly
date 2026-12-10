import { HttpErrorResponse } from '@angular/common/http';

export interface ApiProblem {
  status: number;
  code: string;
  title: string;
  errors: Record<string, string[]>;
}

export function toProblem(error: unknown): ApiProblem {
  if (error instanceof HttpErrorResponse) {
    const body = typeof error.error === 'object' && error.error !== null ? error.error : {};
    return {
      status: error.status,
      code:
        typeof body.code === 'string'
          ? body.code
          : error.status === 0
            ? 'Network.Offline'
            : 'Server.Error',
      title: typeof body.title === 'string' ? body.title : error.message,
      errors: typeof body.errors === 'object' && body.errors !== null ? body.errors : {},
    };
  }

  return { status: 0, code: 'Server.Error', title: String(error), errors: {} };
}
