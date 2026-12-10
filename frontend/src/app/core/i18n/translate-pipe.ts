import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18n } from './i18n';

@Pipe({ name: 't', pure: false })
export class TranslatePipe implements PipeTransform {
  readonly #i18n = inject(I18n);

  transform(key: string, params?: Record<string, string | number | null | undefined>): string {
    return this.#i18n.t(key, params);
  }
}
