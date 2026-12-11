import { Signal, computed, effect, signal } from '@angular/core';

export function afterDelay(source: Signal<boolean>, ms: number): Signal<boolean> {
  const late = signal(false);
  effect((onCleanup) => {
    late.set(false);
    if (!source()) {
      return;
    }
    const timer = setTimeout(() => late.set(true), ms);
    onCleanup(() => clearTimeout(timer));
  });
  return computed(() => source() && late());
}
