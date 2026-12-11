import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { CHANGE_MARK_MS, ChangeMark } from './change-mark';

describe('ChangeMark', () => {
  const sheetOpen = signal(false);
  let changes: ChangeMark;

  beforeEach(() => {
    vi.useFakeTimers();
    sheetOpen.set(false);
    changes = TestBed.runInInjectionContext(() => new ChangeMark(() => !sheetOpen()));
  });

  afterEach(() => vi.useRealTimers());

  it('marks only the changed row', () => {
    changes.mark('a', 'accepted');
    expect(changes.keyFor('a')).toBe('accepted');
    expect(changes.keyFor('b')).toBeNull();
  });

  it('waits for the sheet to close and then fades out on its own', () => {
    sheetOpen.set(true);
    changes.mark('a', 'accepted');
    TestBed.tick();
    vi.advanceTimersByTime(CHANGE_MARK_MS * 3);
    expect(changes.keyFor('a')).toBeNull();

    sheetOpen.set(false);
    TestBed.tick();
    expect(changes.keyFor('a')).toBe('accepted');

    vi.advanceTimersByTime(CHANGE_MARK_MS + 250);
    expect(changes.keyFor('a')).toBeNull();
  });

  it('drops the mark at once when the change is reverted', () => {
    changes.mark('a', 'cancelled');
    TestBed.tick();
    changes.clear();
    expect(changes.keyFor('a')).toBeNull();

    sheetOpen.set(true);
    sheetOpen.set(false);
    TestBed.tick();
    expect(changes.keyFor('a')).toBeNull();
  });
});
