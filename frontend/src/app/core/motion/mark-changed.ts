import { Directive, ElementRef, effect, inject, input, untracked } from '@angular/core';
import { CHANGE_MARK_MS } from './change-mark';

@Directive({ selector: '[appMarkChanged]' })
export class MarkChanged {
  readonly appMarkChanged = input<string | null>(null);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  #animation: Animation | null = null;

  constructor() {
    effect(() => {
      const key = this.appMarkChanged();
      untracked(() => (key ? this.#play() : this.#stop()));
    });
  }

  #play(): void {
    this.#animation?.cancel();
    const host = this.#host.nativeElement;
    const color = getComputedStyle(host).getPropertyValue('--brand-soft').trim();
    this.#animation = host.animate(
      [
        { backgroundColor: color, offset: 0 },
        { backgroundColor: color, offset: 0.2, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
        { backgroundColor: 'transparent', offset: 1 },
      ],
      CHANGE_MARK_MS,
    );
  }

  #stop(): void {
    this.#animation?.cancel();
    this.#animation = null;
  }
}
