import { WritableSignal, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { Loader, loader } from './loader';

describe('loader', () => {
  let range: WritableSignal<string>;
  let replies: Subject<string>[];

  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
  };
  const answer = async (value: string) => {
    const reply = replies[replies.length - 1];
    reply.next(value);
    reply.complete();
    await settle();
  };
  const make = (keepPrevious: boolean): Loader<string> =>
    TestBed.runInInjectionContext(() =>
      loader({
        params: () => range(),
        stream: () => {
          const reply = new Subject<string>();
          replies.push(reply);
          return reply;
        },
        keepPrevious,
      }),
    );

  beforeEach(() => {
    range = signal('7');
    replies = [];
  });

  it('keeps the previous value while the new params load', async () => {
    const chart = make(true);
    await settle();
    await answer('seven days');

    range.set('30');
    await settle();
    expect([chart.value(), chart.isLoading()]).toEqual(['seven days', true]);

    await answer('thirty days');
    expect(chart.value()).toBe('thirty days');
  });

  it('drops the value while loading when it does not keep the previous one', async () => {
    const profile = make(false);
    await settle();
    await answer('ana');

    range.set('30');
    await settle();
    expect(profile.value()).toBeUndefined();
  });

  it('dims the kept value only after 150 ms', async () => {
    const chart = make(true);
    await settle();
    await answer('seven days');

    range.set('30');
    await settle();
    expect(chart.stale()).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 200));
    TestBed.tick();
    expect(chart.stale()).toBe(true);

    await answer('thirty days');
    expect(chart.stale()).toBe(false);
  });
});
