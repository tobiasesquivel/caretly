import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Haptics } from './haptics';

describe('Haptics', () => {
  let vibrate: ReturnType<typeof vi.fn>;
  let reduced: boolean;
  let coarse: boolean;

  beforeEach(() => {
    reduced = false;
    coarse = true;
    vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
    vi.stubGlobal(
      'matchMedia',
      (query: string) =>
        ({
          matches: query.includes('pointer: coarse')
            ? coarse
            : query.includes('reduced-motion')
              ? reduced
              : false,
          media: query,
        }) as MediaQueryList,
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete (navigator as { vibrate?: unknown }).vibrate;
    localStorage.clear();
  });

  it('plays a different pattern for each cue', () => {
    const haptics = TestBed.inject(Haptics);

    haptics.play('booked');
    haptics.play('codeAccepted');
    haptics.play('codeRejected');

    const patterns = vibrate.mock.calls.map(([pattern]) => JSON.stringify(pattern));
    expect(patterns).toHaveLength(3);
    expect(new Set(patterns).size).toBe(3);
  });

  it('stays quiet when the user turned it off, and remembers the choice', () => {
    TestBed.inject(Haptics).set(false);
    TestBed.resetTestingModule();
    const haptics = TestBed.inject(Haptics);

    haptics.play('booked');

    expect(haptics.enabled()).toBe(false);
    expect(vibrate).not.toHaveBeenCalled();
  });

  it('stays quiet when the system asks for reduced motion', () => {
    reduced = true;
    TestBed.inject(Haptics).play('codeRejected');

    expect(vibrate).not.toHaveBeenCalled();
  });

  it('hides itself on devices without touch or without the vibration API', () => {
    coarse = false;
    expect(TestBed.inject(Haptics).supported).toBe(false);

    TestBed.resetTestingModule();
    coarse = true;
    delete (navigator as { vibrate?: unknown }).vibrate;
    const haptics = TestBed.inject(Haptics);
    haptics.play('booked');
    expect(haptics.supported).toBe(false);
  });
});
