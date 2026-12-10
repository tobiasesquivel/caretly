import { DestroyRef, ElementRef, Signal, afterNextRender, inject, signal } from '@angular/core';

export function observeWidth(host: ElementRef<HTMLElement>, fallback: number): Signal<number> {
  const width = signal(fallback);
  const destroyRef = inject(DestroyRef);
  afterNextRender(() => {
    const element = host.nativeElement;
    width.set(Math.max(element.clientWidth, 120));
    const observer = new ResizeObserver((entries) => {
      const next = Math.round(entries[0].contentRect.width);
      if (next > 0 && Math.abs(next - width()) > 1) {
        width.set(next);
      }
    });
    observer.observe(element);
    destroyRef.onDestroy(() => observer.disconnect());
  });
  return width.asReadonly();
}
