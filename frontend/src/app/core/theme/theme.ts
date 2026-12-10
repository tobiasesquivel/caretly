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
  #transition: ViewTransition | undefined;

  readonly mode = this.#mode.asReadonly();

  constructor() {
    const listener = (event: MediaQueryListEvent) => this.#systemDark.set(event.matches);
    this.#media.addEventListener('change', listener);
    inject(DestroyRef).onDestroy(() => this.#media.removeEventListener('change', listener));

    effect(() => {
      const mode = this.#mode();
      const theme = mode === 'dark' || (mode === 'system' && this.#systemDark()) ? 'dark' : 'light';
      if (this.#document.documentElement.dataset['theme'] !== theme) {
        this.#switch(() => this.#apply(theme));
      }
    });
  }

  set(mode: ThemeMode): void {
    this.#mode.set(mode);
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {}
  }

  #apply(theme: 'light' | 'dark'): void {
    const root = this.#document.documentElement;
    root.dataset['theme'] = theme;
    const canvas = getComputedStyle(root).getPropertyValue('--canvas').trim();
    for (const meta of this.#document.querySelectorAll<HTMLMetaElement>(
      'meta[name="theme-color"]',
    )) {
      meta.content = canvas;
    }
  }

  #switch(apply: () => void): void {
    const document = this.#document;
    const root = document.documentElement;
    const crossfade =
      typeof document.startViewTransition === 'function' &&
      !document.querySelector('dialog:modal') &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!crossfade) {
      root.toggleAttribute('data-theme-instant', true);
      apply();
      void root.offsetWidth;
      requestAnimationFrame(() => root.removeAttribute('data-theme-instant'));
      return;
    }
    root.toggleAttribute('data-theme-switch', true);
    const transition = document.startViewTransition(apply);
    this.#transition = transition;
    transition.ready.catch(() => undefined);
    transition.updateCallbackDone.catch(() => undefined);
    void transition.finished
      .catch(() => undefined)
      .then(() => {
        if (this.#transition === transition) {
          this.#transition = undefined;
          root.removeAttribute('data-theme-switch');
        }
      });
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
