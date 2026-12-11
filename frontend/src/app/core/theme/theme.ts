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
  #origin: Element | undefined;
  #surfaces: HTMLElement[] = [];

  readonly mode = this.#mode.asReadonly();

  constructor() {
    const listener = (event: MediaQueryListEvent) => this.#systemDark.set(event.matches);
    this.#media.addEventListener('change', listener);
    inject(DestroyRef).onDestroy(() => this.#media.removeEventListener('change', listener));

    effect(() => {
      const mode = this.#mode();
      const theme = mode === 'dark' || (mode === 'system' && this.#systemDark()) ? 'dark' : 'light';
      const origin = this.#origin;
      this.#origin = undefined;
      if (this.#document.documentElement.dataset['theme'] !== theme) {
        this.#switch(() => this.#apply(theme), origin);
      }
    });
  }

  set(mode: ThemeMode, from?: Element): void {
    this.#origin = mode === this.#mode() ? undefined : from;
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

  #switch(apply: () => void, from: Element | undefined): void {
    const document = this.#document;
    const root = document.documentElement;
    const animate =
      typeof document.startViewTransition === 'function' &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!animate) {
      root.toggleAttribute('data-theme-instant', true);
      apply();
      void root.offsetWidth;
      requestAnimationFrame(() => root.removeAttribute('data-theme-instant'));
      return;
    }
    const origin = from?.isConnected ? from.getBoundingClientRect() : undefined;
    this.#nameSurfaces();
    root.dataset['themeSwitch'] = origin ? 'reveal' : 'fade';
    const transition = document.startViewTransition(apply);
    this.#transition = transition;
    transition.updateCallbackDone.catch(() => undefined);
    transition.ready
      .then(() => {
        if (origin) {
          this.#reveal(origin.left + origin.width / 2, origin.top + origin.height / 2);
        }
      })
      .catch(() => undefined);
    void transition.finished
      .catch(() => undefined)
      .then(() => {
        if (this.#transition === transition) {
          this.#transition = undefined;
          this.#unnameSurfaces();
          root.removeAttribute('data-theme-switch');
        }
      });
  }

  #nameSurfaces(): void {
    this.#unnameSurfaces();
    this.#surfaces = [
      ...this.#document.querySelectorAll<HTMLElement>(':popover-open, dialog:modal'),
    ];
    this.#surfaces.forEach((surface, index) =>
      surface.style.setProperty('view-transition-name', `theme-surface-${index}`, 'important'),
    );
  }

  #unnameSurfaces(): void {
    for (const surface of this.#surfaces) {
      surface.style.removeProperty('view-transition-name');
    }
    this.#surfaces = [];
  }

  #reveal(x: number, y: number): void {
    const root = this.#document.documentElement;
    const style = getComputedStyle(root);
    const duration = parseFloat(style.getPropertyValue('--duration-smooth')) || 570;
    const easing = style.getPropertyValue('--ease-spring-smooth').trim() || 'ease-out';
    const view = this.#document.defaultView;
    const width = view?.innerWidth ?? 0;
    const height = view?.innerHeight ?? 0;
    const radius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
    const layers = [
      { name: 'root', left: 0, top: 0 },
      ...this.#surfaces.map((surface) => {
        const box = surface.getBoundingClientRect();
        const name = surface.style.getPropertyValue('view-transition-name');
        return { name, left: box.left, top: box.top };
      }),
    ];
    for (const layer of layers) {
      const at = `at ${x - layer.left}px ${y - layer.top}px`;
      root.animate(
        { clipPath: [`circle(0px ${at})`, `circle(${radius}px ${at})`] },
        { duration, easing, pseudoElement: `::view-transition-new(${layer.name})` },
      );
    }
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
