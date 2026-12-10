import { DOCUMENT } from '@angular/common';
import { Service, computed, inject, signal } from '@angular/core';
import { LANGUAGES, Language } from './language';
import { en } from './messages/en';
import { es } from './messages/es';
import { pt } from './messages/pt';

const STORAGE_KEY = 'clinica.language';
const dictionaries = { es, en, pt } as const;

type Params = Record<string, string | number | null | undefined>;

@Service()
export class I18n {
  readonly #document = inject(DOCUMENT);
  readonly #language = signal<Language>(this.#initial());

  readonly language = this.#language.asReadonly();
  readonly locale = computed(() => LANGUAGES.find((l) => l.code === this.#language())!.locale);
  readonly #plurals = computed(() => new Intl.PluralRules(this.locale()));

  readonly hasPreference = signal(this.#stored() !== null);

  useDefault(language: string): void {
    if (!this.hasPreference()) {
      this.#apply(language);
    }
  }

  use(language: string | null | undefined): void {
    if (this.#apply(language)) {
      this.hasPreference.set(true);
      try {
        localStorage.setItem(STORAGE_KEY, language!);
      } catch {}
    }
  }

  #apply(language: string | null | undefined): boolean {
    if (language !== 'es' && language !== 'en' && language !== 'pt') {
      return false;
    }

    this.#language.set(language);
    this.#document.documentElement.lang = language;
    return true;
  }

  t(key: string, params?: Params): string {
    const value = this.#lookup(dictionaries[this.#language()], key) ?? this.#lookup(es, key) ?? key;
    let text = value;
    if (value.includes('|')) {
      const [one, other] = value.split('|');
      text = this.#plurals().select(Number(params?.['count'] ?? 0)) === 'one' ? one : other;
    }

    return params
      ? text.replace(/\{(\w+)\}/g, (_, name: string) => String(params[name] ?? ''))
      : text;
  }

  has(key: string): boolean {
    return this.#lookup(dictionaries[this.#language()], key) !== undefined;
  }

  error(code: string | undefined, fallback?: string): string {
    const key = `errors.${code ?? ''}`;
    return code && this.has(key) ? this.t(key) : (fallback ?? this.t('errors.Server.Error'));
  }

  #lookup(source: object, key: string): string | undefined {
    let node: unknown = source;
    for (const part of key.split('.')) {
      if (typeof node !== 'object' || node === null) {
        return this.#flat(source, key);
      }
      node = (node as Record<string, unknown>)[part];
    }
    return typeof node === 'string' ? node : this.#flat(source, key);
  }

  #flat(source: object, key: string): string | undefined {
    const [head, ...rest] = key.split('.');
    const branch = (source as Record<string, unknown>)[head];
    if (typeof branch === 'object' && branch !== null) {
      const value = (branch as Record<string, unknown>)[rest.join('.')];
      return typeof value === 'string' ? value : undefined;
    }
    return undefined;
  }

  #initial(): Language {
    return this.#stored() ?? 'es';
  }

  #stored(): Language | null {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored === 'es' || stored === 'en' || stored === 'pt' ? stored : null;
    } catch {
      return null;
    }
  }
}
