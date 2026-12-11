import { WritableSignal, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { Page } from './page';
import { PagedList, pagedList } from './paged-list';
import { PagedMemory } from './paged-memory';

interface Row {
  id: string;
}

interface Call {
  filter: string;
  cursor: string | null;
  reply: Subject<Page<Row>>;
}

function rows(...ids: string[]): Row[] {
  return ids.map((id) => ({ id }));
}

describe('pagedList', () => {
  let filter: WritableSignal<string>;
  let calls: Call[];
  let list: PagedList<Row>;

  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
  };
  const lastCall = () => calls[calls.length - 1];
  const answer = async (page: Page<Row>) => {
    lastCall().reply.next(page);
    lastCall().reply.complete();
    await settle();
  };
  const fail = async () => {
    lastCall().reply.error(new Error('offline'));
    await settle();
  };
  const ids = () => list.items().map((row) => row.id);

  beforeEach(async () => {
    filter = signal('a');
    calls = [];
    list = TestBed.runInInjectionContext(() =>
      pagedList({
        params: () => filter(),
        load: (value, cursor) => {
          const reply = new Subject<Page<Row>>();
          calls.push({ filter: value, cursor, reply });
          return reply;
        },
      }),
    );
    await settle();
    await answer({ items: rows('1', '2'), nextCursor: 'a2', total: 5 });
  });

  it('walks forward and back showing the range of each page', async () => {
    expect([list.from(), list.to(), list.total(), list.hasPrevious()]).toEqual([1, 2, 5, false]);

    list.next();
    await settle();
    expect(lastCall()).toMatchObject({ filter: 'a', cursor: 'a2' });
    await answer({ items: rows('3', '4'), nextCursor: 'a4', total: 5 });
    expect(ids()).toEqual(['3', '4']);
    expect([list.from(), list.to(), list.page(), list.hasPrevious()]).toEqual([3, 4, 2, true]);

    list.previous();
    await settle();
    expect(lastCall()).toMatchObject({ filter: 'a', cursor: null });
    await answer({ items: rows('1', '2'), nextCursor: 'a2', total: 5 });
    expect([list.from(), list.page()]).toEqual([1, 1]);
  });

  it('keeps the page it showed when the next page fails, and retries the same cursor', async () => {
    list.next();
    await settle();
    await fail();

    expect(ids()).toEqual(['1', '2']);
    expect([list.page(), list.hasPrevious(), list.hasNext()]).toEqual([1, false, true]);

    list.next();
    await settle();
    expect(lastCall()).toMatchObject({ filter: 'a', cursor: 'a2' });
    await answer({ items: rows('3', '4'), nextCursor: null, total: 4 });
    expect(list.page()).toBe(2);

    list.previous();
    await settle();
    expect(lastCall().cursor).toBeNull();
  });

  it('never sends a cursor from one filter with another filter', async () => {
    filter.set('b');
    await settle();
    expect(lastCall()).toMatchObject({ filter: 'b', cursor: null });
    await fail();

    expect(ids()).toEqual([]);
    expect(list.hasNext()).toBe(false);
    const before = calls.length;
    list.next();
    await settle();
    expect(calls.length).toBe(before);
  });

  it('keeps showing the previous filter until the new one answers, then goes to its first page', async () => {
    list.next();
    await settle();
    await answer({ items: rows('3', '4'), nextCursor: 'a4', total: 5 });

    filter.set('b');
    await settle();
    expect(lastCall()).toMatchObject({ filter: 'b', cursor: null });
    expect([ids(), list.initialLoading(), list.replaced()]).toEqual([['3', '4'], false, false]);

    await answer({ items: rows('9'), nextCursor: null, total: 1 });
    expect([ids(), list.page(), list.from(), list.total()]).toEqual([['9'], 1, 1, 1]);
    expect(list.replaced()).toBe(true);
  });

  it('shows the skeleton only before the first page ever arrives', async () => {
    expect(list.initialLoading()).toBe(false);
    filter.set('b');
    await settle();
    expect(list.initialLoading()).toBe(false);
  });

  it('dims the previous list only when the answer takes longer than 150 ms', async () => {
    filter.set('b');
    await settle();
    expect(list.stale()).toBe(false);

    await new Promise((resolve) => setTimeout(resolve, 60));
    TestBed.tick();
    expect(list.stale()).toBe(false);

    await new Promise((resolve) => setTimeout(resolve, 140));
    TestBed.tick();
    expect(list.stale()).toBe(true);

    await answer({ items: rows('9'), nextCursor: null, total: 1 });
    expect(list.stale()).toBe(false);
  });

  it('shows the last filter the user picked when answers come back out of order', async () => {
    filter.set('b');
    await settle();
    const forB = lastCall();
    filter.set('c');
    await settle();
    const forC = lastCall();
    expect([forB.filter, forC.filter]).toEqual(['b', 'c']);

    forC.reply.next({ items: rows('c1'), nextCursor: null, total: 1 });
    forC.reply.complete();
    await settle();
    forB.reply.next({ items: rows('b1'), nextCursor: 'b1', total: 9 });
    forB.reply.complete();
    await settle();

    expect([ids(), list.total(), list.hasNext()]).toEqual([['c1'], 1, false]);
  });

  it('ignores an answer for a filter the user already left', async () => {
    filter.set('b');
    await settle();
    const forB = lastCall();
    filter.set('c');
    await settle();

    forB.reply.next({ items: rows('b1'), nextCursor: null, total: 1 });
    forB.reply.complete();
    await settle();
    expect(ids()).toEqual(['1', '2']);

    await answer({ items: rows('c1'), nextCursor: null, total: 1 });
    expect(ids()).toEqual(['c1']);
  });

  it('animates again after a row changes once the filter swap is done', async () => {
    filter.set('b');
    await settle();
    await answer({ items: rows('9'), nextCursor: null, total: 1 });
    expect(list.replaced()).toBe(true);

    list.upsert({ id: '9' });
    expect(list.replaced()).toBe(false);
  });

  it('lets the user go back from a page that came back empty', async () => {
    list.next();
    await settle();
    await answer({ items: [], nextCursor: null, total: 2 });

    expect([list.items().length, list.page(), list.hasPrevious(), list.from()]).toEqual([
      0,
      2,
      true,
      0,
    ]);
  });

  it('reloads from the first page', async () => {
    list.next();
    await settle();
    await answer({ items: rows('3', '4'), nextCursor: 'a4', total: 5 });

    list.reload();
    await settle();
    expect(lastCall()).toMatchObject({ filter: 'a', cursor: null });
    expect(ids()).toEqual(['3', '4']);
    await answer({ items: rows('0', '1'), nextCursor: 'a1', total: 6 });
    expect([ids(), list.page(), list.total()]).toEqual([['0', '1'], 1, 6]);
  });

  it('shows the remembered page at once and refreshes it without counting as loading', async () => {
    const memory = signal<PagedMemory<Row> | undefined>(undefined);
    const remembered = TestBed.runInInjectionContext(() =>
      pagedList({
        params: () => filter(),
        load: (value, cursor) => {
          const reply = new Subject<Page<Row>>();
          calls.push({ filter: value, cursor, reply });
          return reply;
        },
        memory,
      }),
    );
    await settle();
    await answer({ items: rows('1', '2'), nextCursor: 'a2', total: 5 });
    remembered.next();
    await settle();
    await answer({ items: rows('3', '4'), nextCursor: 'a4', total: 5 });

    const returning = TestBed.runInInjectionContext(() =>
      pagedList({
        params: () => filter(),
        load: (value, cursor) => {
          const reply = new Subject<Page<Row>>();
          calls.push({ filter: value, cursor, reply });
          return reply;
        },
        memory,
      }),
    );
    await settle();

    expect(returning.items().map((row) => row.id)).toEqual(['3', '4']);
    expect([returning.page(), returning.loading()]).toEqual([2, false]);
    expect(lastCall()).toMatchObject({ filter: 'a', cursor: 'a2' });
    await answer({ items: rows('3', '5'), nextCursor: 'a5', total: 5 });
    expect(returning.items().map((row) => row.id)).toEqual(['3', '5']);
  });
});
