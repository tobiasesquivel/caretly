import { DestroyRef, Signal, effect, inject, signal } from '@angular/core';

export function debounced<T>(source: Signal<T>, ms = 250): Signal<T> {
  const value = signal(source());
  let timer: ReturnType<typeof setTimeout> | undefined;
  effect(() => {
    const next = source();
    clearTimeout(timer);
    timer = setTimeout(() => value.set(next), ms);
  });
  inject(DestroyRef).onDestroy(() => clearTimeout(timer));
  return value.asReadonly();
}
