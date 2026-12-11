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

  it('defaults to light until a preference is chosen', () => {
    localStorage.removeItem('clinica.theme');
    const theme = TestBed.inject(Theme);
    TestBed.tick();

    expect(theme.mode()).toBe('light');
    expect(root.dataset['theme']).toBe('light');
    expect(localStorage.getItem('clinica.theme')).toBeNull();
  });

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

  it('reveals the new theme in a circle from the chosen option to the farthest corner', async () => {
    withViewTransitions();
    const animate = vi.fn();
    root.animate = animate;
    vi.stubGlobal('innerWidth', 1000);
    vi.stubGlobal('innerHeight', 700);
    const option = document.createElement('button');
    document.body.append(option);
    option.getBoundingClientRect = () => DOMRect.fromRect({ x: 180, y: 80, width: 40, height: 40 });
    const theme = TestBed.inject(Theme);
    TestBed.tick();

    theme.set('dark', option);
    TestBed.tick();
    await transitions[0].ready;
    await Promise.resolve();

    expect(root.dataset['themeSwitch']).toBe('reveal');
    expect(animate).toHaveBeenCalledWith(
      { clipPath: ['circle(0px at 200px 100px)', 'circle(1000px at 200px 100px)'] },
      expect.objectContaining({ pseudoElement: '::view-transition-new(root)' }),
    );
    option.remove();
    delete (root as { animate?: unknown }).animate;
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
