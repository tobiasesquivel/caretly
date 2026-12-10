import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Theme } from './theme';

type FakeTransition = {
  ready: Promise<void>;
  updateCallbackDone: Promise<void>;
  finished: Promise<void>;
  finish: () => void;
};

function fakeTransition(update: () => void): FakeTransition {
  update();
  let finish = () => undefined as void;
  const finished = new Promise<void>((resolve) => (finish = resolve));
  return { ready: Promise.resolve(), updateCallbackDone: Promise.resolve(), finished, finish };
}

describe('Theme', () => {
  const root = document.documentElement;
  let transitions: FakeTransition[];

  beforeEach(() => {
    localStorage.setItem('clinica.theme', 'light');
    root.dataset['theme'] = 'light';
    root.removeAttribute('data-theme-switch');
    root.removeAttribute('data-theme-instant');
    transitions = [];
    vi.stubGlobal(
      'matchMedia',
      (query: string) =>
        ({
          matches: false,
          media: query,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
        }) as unknown as MediaQueryList,
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete (document as { startViewTransition?: unknown }).startViewTransition;
    localStorage.clear();
  });

  function withViewTransitions(): void {
    (document as { startViewTransition?: unknown }).startViewTransition = (update: () => void) => {
      const transition = fakeTransition(update);
      transitions.push(transition);
      return transition;
    };
  }

  it('switches instantly with transitions off when view transitions are missing', () => {
    const theme = TestBed.inject(Theme);
    TestBed.tick();

    theme.set('dark');
    TestBed.tick();

    expect(root.dataset['theme']).toBe('dark');
    expect(root.hasAttribute('data-theme-instant')).toBe(true);
    expect(localStorage.getItem('clinica.theme')).toBe('dark');
  });

  it('keeps the theme-switch flag until the latest transition finishes', async () => {
    withViewTransitions();
    const theme = TestBed.inject(Theme);
    TestBed.tick();

    theme.set('dark');
    TestBed.tick();
    expect(root.dataset['theme']).toBe('dark');
    expect(root.hasAttribute('data-theme-switch')).toBe(true);

    theme.set('light');
    TestBed.tick();
    transitions[0].finish();
    await transitions[0].finished;
    await Promise.resolve();
    expect(root.hasAttribute('data-theme-switch')).toBe(true);

    transitions[1].finish();
    await transitions[1].finished;
    await Promise.resolve();
    expect(root.hasAttribute('data-theme-switch')).toBe(false);
    expect(root.dataset['theme']).toBe('light');
  });

  it('does nothing when the resolved theme is already applied', () => {
    withViewTransitions();
    const theme = TestBed.inject(Theme);
    TestBed.tick();

    theme.set('system');
    TestBed.tick();

    expect(transitions).toHaveLength(0);
    expect(root.dataset['theme']).toBe('light');
  });
});
