import {
  Directive,
  ElementRef,
  afterEveryRender,
  booleanAttribute,
  inject,
  input,
} from '@angular/core';
import { prefersReducedMotion } from './reduced-motion';
import { spring } from './spring';

@Directive({ selector: '[appFlip]' })
export class Flip {
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  #positions = new Map<string, LayoutPosition>();
  #first = true;
  readonly animate = input(true, { alias: 'appFlip', transform: booleanAttribute });

  constructor() {
    afterEveryRender({
      read: () => {
        const container = this.#host.nativeElement;
        const items = Array.from(container.querySelectorAll<HTMLElement>(':scope > [data-flip]'));
        const next = new Map<string, LayoutPosition>();
        const still = prefersReducedMotion() || !this.animate();
        for (const item of items) {
          const key = item.dataset['flip']!;
          const position = layoutPosition(container, item);
          next.set(key, position);
          const before = this.#positions.get(key);
          if (still) {
            continue;
          }
          if (before) {
            const dx = before.x - position.x;
            const dy = before.y - position.y;
            if (Math.abs(dx) >= 2 || Math.abs(dy) >= 2) {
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

interface LayoutPosition {
  x: number;
  y: number;
}

function layoutPosition(container: HTMLElement, item: HTMLElement): LayoutPosition {
  if (item.offsetParent === container) {
    return { x: item.offsetLeft, y: item.offsetTop };
  }
  return { x: item.offsetLeft - container.offsetLeft, y: item.offsetTop - container.offsetTop };
}
