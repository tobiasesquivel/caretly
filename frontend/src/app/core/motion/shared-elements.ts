import { DOCUMENT } from '@angular/common';
import { Service, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router } from '@angular/router';
import { SharedPart } from './shared-part';

const PARTS: SharedPart[] = ['avatar', 'name'];

interface Pose {
  transform: string;
  width: string;
  height: string;
}

interface Flight {
  key: string;
  poses: Map<SharedPart, Pose>;
}

export function sharedName(part: SharedPart): string {
  return `shared-${part}`;
}

@Service()
export class SharedElements {
  readonly #document = inject(DOCUMENT);
  readonly #active = signal<string | null>(null);
  #transition: ViewTransition | undefined;
  #interrupted: Flight | undefined;

  readonly active = this.#active.asReadonly();

  constructor() {
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (event instanceof NavigationStart) {
          this.#interrupted = this.#flight();
        }
      });
  }

  start(transition: ViewTransition, from: string, to: string): void {
    const interrupted = this.#interrupted;
    this.#interrupted = undefined;
    this.#unname();
    const elements = this.#elements();
    const key = [to, from].find((k) => elements.some((e) => e.dataset['shared'] === k)) ?? null;
    this.#transition = transition;
    this.#active.set(key);
    if (!key) {
      return;
    }
    for (const element of elements) {
      if (element.dataset['shared'] === key) {
        element.style.setProperty(
          'view-transition-name',
          sharedName(element.dataset['sharedPart'] as SharedPart),
        );
      }
    }
    if (interrupted?.key === key) {
      transition.ready.then(() => this.#resume(interrupted)).catch(() => undefined);
    }
    void transition.finished
      .catch(() => undefined)
      .then(() => {
        if (this.#transition === transition) {
          this.#transition = undefined;
          this.#active.set(null);
          this.#unname();
        }
      });
  }

  #elements(): HTMLElement[] {
    return [...this.#document.querySelectorAll<HTMLElement>('[data-shared]')];
  }

  #unname(): void {
    for (const element of this.#elements()) {
      element.style.removeProperty('view-transition-name');
    }
  }

  #flight(): Flight | undefined {
    const key = this.#active();
    const view = this.#document.defaultView;
    if (!this.#transition || !key || !view) {
      return undefined;
    }
    const poses = new Map<SharedPart, Pose>();
    for (const part of PARTS) {
      const style = view.getComputedStyle(
        this.#document.documentElement,
        `::view-transition-group(${sharedName(part)})`,
      );
      if (style.width.endsWith('px')) {
        poses.set(part, { transform: style.transform, width: style.width, height: style.height });
      }
    }
    return poses.size ? { key, poses } : undefined;
  }

  #resume(flight: Flight): void {
    const animations = this.#document.getAnimations();
    for (const [part, pose] of flight.poses) {
      const pseudo = `::view-transition-group(${sharedName(part)})`;
      const effect = animations
        .map((animation) => animation.effect)
        .find(
          (e): e is KeyframeEffect => e instanceof KeyframeEffect && e.pseudoElement === pseudo,
        );
      const keyframes = effect?.getKeyframes();
      if (!effect || !keyframes || keyframes.length < 2) {
        continue;
      }
      const [first, ...rest] = keyframes.map(({ computedOffset: _, ...frame }) => frame);
      effect.setKeyframes([{ ...first, ...pose }, ...rest]);
    }
  }
}
