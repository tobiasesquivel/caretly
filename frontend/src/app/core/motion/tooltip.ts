import { Directive, ElementRef, OnDestroy, inject, input } from '@angular/core';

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
  #bubble: HTMLElement | null = null;

  schedule(): void {
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this.#show(), 450);
  }

  hide(): void {
    clearTimeout(this.#timer);
    const bubble = this.#bubble;
    this.#bubble = null;
    if (bubble) {
      bubble.style.opacity = '0';
      bubble.style.transform = 'translate(-50%, 2px) scale(0.98)';
      setTimeout(() => bubble.remove(), 150);
    }
  }

  ngOnDestroy(): void {
    clearTimeout(this.#timer);
    this.#bubble?.remove();
  }

  #show(): void {
    const text = this.appTooltip();
    if (!text || this.#bubble) {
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
      transform: 'translate(-50%, 2px) scale(0.98)',
      opacity: '0',
      transition: 'opacity 150ms ease, transform 250ms var(--ease-spring-snappy)',
      transformOrigin: 'top center',
    });
    document.body.append(bubble);
    requestAnimationFrame(() => {
      bubble.style.opacity = '1';
      bubble.style.transform = 'translate(-50%, 0) scale(1)';
    });
    this.#bubble = bubble;
  }
}
