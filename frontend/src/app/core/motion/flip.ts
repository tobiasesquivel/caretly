import { Directive, ElementRef, afterEveryRender, inject } from '@angular/core';
import { prefersReducedMotion } from './reduced-motion';
import { spring } from './spring';

@Directive({ selector: '[appFlip]' })
export class Flip {
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  #positions = new Map<string, DOMRect>();
  #first = true;

  constructor() {
    afterEveryRender({
      read: () => {
        const container = this.#host.nativeElement;
        const items = Array.from(container.querySelectorAll<HTMLElement>(':scope > [data-flip]'));
        const next = new Map<string, DOMRect>();
        const reduce = prefersReducedMotion();
        for (const item of items) {
          const key = item.dataset['flip']!;
          const rect = item.getBoundingClientRect();
          next.set(key, rect);
          const before = this.#positions.get(key);
          if (reduce) {
            continue;
          }
          if (before) {
            const dx = before.left - rect.left;
            const dy = before.top - rect.top;
            if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
              item.animate(
                [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
                { ...spring('smooth'), composite: 'add' },
              );
            }
          } else if (!this.#first) {
            item.animate(
              [
                { opacity: 0, transform: 'scale(0.96)', filter: 'blur(4px)' },
                { opacity: 1, transform: 'scale(1)', filter: 'blur(0)' },
              ],
              { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
            );
          }
        }
        this.#positions = next;
        this.#first = false;
      },
    });
  }
}
