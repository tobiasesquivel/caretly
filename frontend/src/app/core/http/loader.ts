import { Signal, computed, signal } from '@angular/core';
import { RxResourceOptions, rxResource } from '@angular/core/rxjs-interop';
import { tap } from 'rxjs';
import { afterDelay } from '../format/after-delay';

export interface Loader<T> {
  value: Signal<T | undefined>;
  hasValue: Signal<boolean>;
  isLoading: Signal<boolean>;
  stale: Signal<boolean>;
  error: Signal<Error | undefined>;
  set(value: T): void;
  reload(): void;
}

export function loader<T, P = unknown>(
  options: RxResourceOptions<T, P> & { keepPrevious?: boolean },
): Loader<T> {
  const last = signal<T | undefined>(undefined);
  const ref = rxResource<T, P>({
    ...options,
    stream: (params) => options.stream(params).pipe(tap((value) => last.set(value))),
  });
  const hasValue = computed(() => ref.hasValue());
  const current = computed(() => (hasValue() ? ref.value() : undefined));
  const keep = options.keepPrevious === true;
  return {
    value: keep ? computed(() => current() ?? (ref.isLoading() ? last() : undefined)) : current,
    hasValue,
    isLoading: ref.isLoading,
    stale: keep
      ? afterDelay(
          computed(() => ref.isLoading() && last() !== undefined),
          150,
        )
      : signal(false).asReadonly(),
    error: ref.error,
    set: (value) => {
      last.set(value);
      ref.set(value);
    },
    reload: () => {
      ref.reload();
    },
  };
}
