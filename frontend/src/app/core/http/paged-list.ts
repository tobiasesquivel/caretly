import { Signal, computed, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable, firstValueFrom } from 'rxjs';
import { Page } from './page';

interface Identified {
  id: string;
  version?: number;
}

interface Extra<T> {
  key: string;
  items: T[];
  cursor: string | null;
}

export interface PagedList<T extends Identified> {
  items: Signal<T[]>;
  loading: Signal<boolean>;
  loadingMore: Signal<boolean>;
  hasMore: Signal<boolean>;
  error: Signal<unknown>;
  loadMore(): Promise<void>;
  upsert(item: T): void;
  reload(): void;
}

export function pagedList<T extends Identified, P>(options: {
  params: () => P;
  load: (params: P, cursor: string | null) => Observable<Page<T>>;
}): PagedList<T> {
  const key = computed(() => JSON.stringify(options.params()));
  const extra = signal<Extra<T> | null>(null);
  const overrides = signal<Map<string, T>>(new Map());
  const loadingMore = signal(false);

  const first = rxResource({
    params: () => ({ key: key(), value: options.params() }),
    stream: ({ params }) => options.load(params.value, null),
  });

  const current = computed(() => {
    const value = extra();
    return value && value.key === key() ? value : null;
  });

  const firstPage = computed(() => (first.hasValue() ? first.value() : undefined));

  const items = computed(() => {
    const base = [...(firstPage()?.items ?? []), ...(current()?.items ?? [])];
    const patches = overrides();
    return base.map((item) => {
      const patch = patches.get(item.id);
      return patch &&
        (patch.version === undefined || item.version === undefined || patch.version >= item.version)
        ? patch
        : item;
    });
  });

  const nextCursor = computed(() => {
    const more = current();
    return more ? more.cursor : (firstPage()?.nextCursor ?? null);
  });

  return {
    items,
    loading: first.isLoading,
    loadingMore,
    hasMore: computed(() => nextCursor() !== null && !first.isLoading()),
    error: first.error,
    async loadMore() {
      const from = nextCursor();
      if (!from || loadingMore()) {
        return;
      }
      const started = key();
      loadingMore.set(true);
      try {
        const page = await firstValueFrom(options.load(options.params(), from));
        if (started === key()) {
          extra.update((value) => ({
            key: started,
            items: [...(value && value.key === started ? value.items : []), ...page.items],
            cursor: page.nextCursor,
          }));
        }
      } finally {
        loadingMore.set(false);
      }
    },
    upsert(item: T) {
      overrides.update((map) => new Map(map).set(item.id, item));
    },
    reload() {
      extra.set(null);
      first.reload();
    },
  };
}
