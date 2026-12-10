import { Signal, computed, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable, map } from 'rxjs';
import { Page } from './page';

interface Identified {
  id: string;
  version?: number;
}

interface Stop {
  cursor: string | null;
  offset: number;
}

interface Shown<T> {
  page: Page<T>;
  offset: number;
}

export interface PagedList<T extends Identified> {
  items: Signal<T[]>;
  loading: Signal<boolean>;
  error: Signal<unknown>;
  from: Signal<number>;
  to: Signal<number>;
  total: Signal<number>;
  page: Signal<number>;
  hasPrevious: Signal<boolean>;
  hasNext: Signal<boolean>;
  next(): void;
  previous(): void;
  upsert(item: T): void;
  reload(): void;
}

export function pagedList<T extends Identified, P>(options: {
  params: () => P;
  load: (params: P, cursor: string | null) => Observable<Page<T>>;
}): PagedList<T> {
  const key = computed(() => JSON.stringify(options.params()));
  const trail = linkedSignal<string, Stop[]>({
    source: key,
    computation: () => [{ cursor: null, offset: 0 }],
  });
  const stop = computed(() => trail()[trail().length - 1]);
  const overrides = signal<Map<string, T>>(new Map());

  const resource = rxResource({
    params: () => ({ key: key(), value: options.params(), stop: stop() }),
    stream: ({ params }) =>
      options
        .load(params.value, params.stop.cursor)
        .pipe(map((page): Shown<T> => ({ page, offset: params.stop.offset }))),
  });

  const shown = linkedSignal<Shown<T> | undefined, Shown<T> | undefined>({
    source: () => (resource.hasValue() ? resource.value() : undefined),
    computation: (current, previous) => current ?? previous?.value,
  });

  const items = computed(() => {
    const patches = overrides();
    return (shown()?.page.items ?? []).map((item) => {
      const patch = patches.get(item.id);
      return patch &&
        (patch.version === undefined || item.version === undefined || patch.version >= item.version)
        ? patch
        : item;
    });
  });

  const loading = resource.isLoading;
  const offset = computed(() => shown()?.offset ?? 0);

  return {
    items,
    loading,
    error: resource.error,
    from: computed(() => (items().length ? offset() + 1 : 0)),
    to: computed(() => offset() + items().length),
    total: computed(() => shown()?.page.total ?? 0),
    page: computed(() => trail().length),
    hasPrevious: computed(() => trail().length > 1),
    hasNext: computed(() => !!shown()?.page.nextCursor),
    next() {
      const current = shown();
      if (loading() || !current?.page.nextCursor) {
        return;
      }
      trail.update((stops) => [
        ...stops,
        { cursor: current.page.nextCursor, offset: current.offset + current.page.items.length },
      ]);
    },
    previous() {
      if (loading() || trail().length < 2) {
        return;
      }
      trail.update((stops) => stops.slice(0, -1));
    },
    upsert(item: T) {
      overrides.update((patches) => new Map(patches).set(item.id, item));
    },
    reload() {
      trail.set([{ cursor: null, offset: 0 }]);
    },
  };
}
