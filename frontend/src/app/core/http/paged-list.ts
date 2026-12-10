import { Signal, computed, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable, map, tap } from 'rxjs';
import { Page } from './page';

interface Identified {
  id: string;
  version?: number;
}

interface Stop {
  cursor: string | null;
  offset: number;
}

interface Loaded<T> {
  key: string;
  stops: Stop[];
  page: Page<T>;
}

const FIRST: Stop[] = [{ cursor: null, offset: 0 }];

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
  const wanted = linkedSignal<string, Stop[]>({ source: key, computation: () => FIRST });
  const overrides = signal<Map<string, T>>(new Map());

  const last = signal<Loaded<T> | undefined>(undefined);

  const resource = rxResource({
    params: () => ({ key: key(), value: options.params(), stops: wanted() }),
    stream: ({ params }) =>
      options.load(params.value, params.stops[params.stops.length - 1].cursor).pipe(
        map((page): Loaded<T> => ({ key: params.key, stops: params.stops, page })),
        tap((loaded) => last.set(loaded)),
      ),
  });

  const shown = computed(() => {
    const loaded = last();
    return loaded?.key === key() ? loaded : undefined;
  });
  const stops = computed(() => shown()?.stops ?? FIRST);
  const offset = computed(() => stops()[stops().length - 1].offset);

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

  return {
    items,
    loading,
    error: resource.error,
    from: computed(() => (items().length ? offset() + 1 : 0)),
    to: computed(() => offset() + items().length),
    total: computed(() => shown()?.page.total ?? 0),
    page: computed(() => stops().length),
    hasPrevious: computed(() => stops().length > 1),
    hasNext: computed(() => !!shown()?.page.nextCursor),
    next() {
      const current = shown();
      if (loading() || !current?.page.nextCursor) {
        return;
      }
      wanted.set([
        ...current.stops,
        { cursor: current.page.nextCursor, offset: offset() + current.page.items.length },
      ]);
    },
    previous() {
      if (loading() || stops().length < 2) {
        return;
      }
      wanted.set(stops().slice(0, -1));
    },
    upsert(item: T) {
      overrides.update((patches) => new Map(patches).set(item.id, item));
    },
    reload() {
      wanted.set([...FIRST]);
    },
  };
}
