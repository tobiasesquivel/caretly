import { DOCUMENT } from '@angular/common';
import { DestroyRef, Service, effect, inject, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'clinica.theme';

@Service()
export class Theme {
  readonly #document = inject(DOCUMENT);
  readonly #mode = signal<ThemeMode>(this.#stored());
  readonly #media = matchMedia('(prefers-color-scheme: dark)');
  readonly #systemDark = signal(this.#media.matches);

  readonly mode = this.#mode.asReadonly();

  constructor() {
    const listener = (event: MediaQueryListEvent) => this.#systemDark.set(event.matches);
    this.#media.addEventListener('change', listener);
    inject(DestroyRef).onDestroy(() => this.#media.removeEventListener('change', listener));

    effect(() => {
      const mode = this.#mode();
      const dark = mode === 'dark' || (mode === 'system' && this.#systemDark());
      const root = this.#document.documentElement;
      const apply = () => {
        root.dataset['theme'] = dark ? 'dark' : 'light';
        const canvas = getComputedStyle(root).getPropertyValue('--canvas').trim();
        for (const meta of this.#document.querySelectorAll<HTMLMetaElement>(
          'meta[name="theme-color"]',
        )) {
          meta.content = canvas;
        }
      };
      if (root.dataset['theme'] === (dark ? 'dark' : 'light')) {
        return;
      }
      const start = (
        this.#document as Document & { startViewTransition?: (cb: () => void) => unknown }
      ).startViewTransition;
      if (start && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        start.call(this.#document, apply);
      } else {
        apply();
      }
    });
  }

  set(mode: ThemeMode): void {
    this.#mode.set(mode);
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {}
  }

  #stored(): ThemeMode {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      return value === 'light' || value === 'dark' ? value : 'system';
    } catch {
      return 'system';
    }
  }
}
