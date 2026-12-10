import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';
import { I18n } from '../../core/i18n/i18n';
import { TranslatePipe } from '../../core/i18n/translate-pipe';

@Component({
  selector: 'app-field',
  templateUrl: './field.html',
  imports: [TranslatePipe],
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Field {
  readonly #i18n = inject(I18n);
  readonly label = input<string>('');
  readonly hint = input<string>('');
  readonly for = input<string>('');
  readonly optional = input(false);
  readonly control = input<FieldTree<unknown> | null>(null);
  readonly serverError = input<string | null>(null);

  protected readonly error = computed(() => {
    const server = this.serverError();
    if (server) {
      return server;
    }
    const control = this.control();
    if (!control) {
      return null;
    }
    const state = control();
    if (!state.touched() || !state.invalid()) {
      return null;
    }
    const first = state.errors()[0] as unknown as
      { kind: string; message?: string; [key: string]: unknown } | undefined;
    if (!first) {
      return null;
    }
    if (first.message) {
      return this.#i18n.t(first.message);
    }
    const params: Record<string, string | number> = {};
    for (const [key, value] of Object.entries(first)) {
      if (typeof value === 'number' || typeof value === 'string') {
        params[key] = value;
      }
    }
    params['min'] = (first['minLength'] ?? first['min'] ?? '') as string;
    params['max'] = (first['maxLength'] ?? first['max'] ?? '') as string;
    return this.#i18n.t(`validation.${first.kind}`, params);
  });
}
