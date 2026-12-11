import { Directive, ElementRef, OnDestroy, inject, input } from '@angular/core';
import { prefersReducedMotion } from './reduced-motion';

const HIDDEN = 'translate(-50%, 2px) scale(0.98)';
const SHOWN = 'translate(-50%, 0) scale(1)';

@Directive({
  selector: '[appTooltip]',
  host: {
    '(pointerenter)': 'schedule()',
    '(pointerleave)': 'hide()',
    '(focus)': 'schedule()',
    '(blur)': 'hide()',
    '(keydown.escape)': 'hide()',
  },
})
export class Tooltip implements OnDestroy {
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly appTooltip = input.required<string>();
  #timer: ReturnType<typeof setTimeout> | undefined;
  #removal: ReturnType<typeof setTimeout> | undefined;
  #bubble: HTMLElement | null = null;

  schedule(): void {
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this.#show(), this.#removal ? 0 : 450);
  }

  hide(): void {
    clearTimeout(this.#timer);
    const bubble = this.#bubble;
    if (!bubble || this.#removal) {
      return;
    }
    bubble.style.opacity = '0';
    bubble.style.transform = prefersReducedMotion() ? SHOWN : HIDDEN;
    this.#removal = setTimeout(() => {
      this.#removal = undefined;
      this.#bubble = null;
      bubble.remove();
    }, 150);
  }

  ngOnDestroy(): void {
    clearTimeout(this.#timer);
    clearTimeout(this.#removal);
    this.#bubble?.remove();
  }

  #show(): void {
    const text = this.appTooltip();
    if (!text) {
      return;
    }
    if (this.#bubble) {
      clearTimeout(this.#removal);
      this.#removal = undefined;
      this.#bubble.textContent = text;
      this.#reveal(this.#bubble);
      return;
    }
    const rect = this.#host.nativeElement.getBoundingClientRect();
    const bubble = document.createElement('div');
    bubble.textContent = text;
    bubble.setAttribute('role', 'tooltip');
    bubble.className =
      'pointer-events-none fixed z-[70] rounded-lg bg-ink px-2.5 py-1.5 text-xs font-medium text-canvas shadow-raised';
    Object.assign(bubble.style, {
      left: `${rect.left + rect.width / 2}px`,
      top: `${rect.bottom + 8}px`,
      transform: prefersReducedMotion() ? SHOWN : HIDDEN,
      opacity: '0',
      transition: 'opacity 150ms ease, transform 250ms var(--ease-spring-snappy)',
      transformOrigin: 'top center',
    });
    document.body.append(bubble);
    this.#bubble = bubble;
    requestAnimationFrame(() => this.#reveal(bubble));
  }

  #reveal(bubble: HTMLElement): void {
    bubble.style.opacity = '1';
    bubble.style.transform = SHOWN;
  }
}
