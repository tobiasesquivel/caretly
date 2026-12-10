import { Signal, computed } from '@angular/core';
import { RxResourceOptions, rxResource } from '@angular/core/rxjs-interop';

export interface Loader<T> {
  value: Signal<T | undefined>;
  hasValue: Signal<boolean>;
  isLoading: Signal<boolean>;
  error: Signal<Error | undefined>;
  set(value: T): void;
  reload(): void;
}

export function loader<T, P = unknown>(options: RxResourceOptions<T, P>): Loader<T> {
  const ref = rxResource<T, P>(options);
  const hasValue = computed(() => ref.hasValue());
  return {
    value: computed(() => (hasValue() ? ref.value() : undefined)),
    hasValue,
    isLoading: ref.isLoading,
    error: ref.error,
    set: (value) => ref.set(value),
    reload: () => {
      ref.reload();
    },
  };
}
