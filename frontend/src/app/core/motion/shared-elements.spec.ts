import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SharedElements } from './shared-elements';

type FakeTransition = ViewTransition & { finish: () => void };

function fakeTransition(): FakeTransition {
  let finish = () => undefined as void;
  const finished = new Promise<void>((resolve) => (finish = resolve));
  return {
    ready: new Promise<void>(() => undefined),
    updateCallbackDone: Promise.resolve(),
    finished,
    finish,
    skipTransition: () => undefined,
  } as unknown as FakeTransition;
}

function shared(key: string, part: 'avatar' | 'name'): HTMLElement {
  const element = document.createElement('span');
  element.dataset['shared'] = key;
  element.dataset['sharedPart'] = part;
  document.body.append(element);
  return element;
}

const name = (element: HTMLElement) => element.style.getPropertyValue('view-transition-name');

describe('SharedElements', () => {
  let elements: SharedElements;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    elements = TestBed.inject(SharedElements);
  });

  afterEach(() => document.body.replaceChildren());

  it('names only the tapped row whose link is the destination', () => {
    const avatar = shared('/app/pacientes/1', 'avatar');
    const label = shared('/app/pacientes/1', 'name');
    const other = shared('/app/pacientes/2', 'avatar');

    elements.start(fakeTransition(), '/app/pacientes', '/app/pacientes/1');

    expect([name(avatar), name(label), name(other)]).toEqual(['shared-avatar', 'shared-name', '']);
    expect(elements.active()).toBe('/app/pacientes/1');
  });

  it('names the header of the page being left when going back', () => {
    const header = shared('/app/pacientes/1', 'avatar');

    elements.start(fakeTransition(), '/app/pacientes/1', '/app/pacientes');

    expect(name(header)).toBe('shared-avatar');
    expect(elements.active()).toBe('/app/pacientes/1');
  });

  it('stays out of the way when nothing on screen leads to the destination', () => {
    const avatar = shared('/app/pacientes/1', 'avatar');

    elements.start(fakeTransition(), '/app/usuarios', '/app/pacientes/2');

    expect([name(avatar), elements.active()]).toEqual(['', null]);
  });

  it('keeps the names of a newer trip when an interrupted one finishes', async () => {
    const avatar = shared('/app/pacientes/1', 'avatar');
    const first = fakeTransition();
    const second = fakeTransition();

    elements.start(first, '/app/pacientes', '/app/pacientes/1');
    elements.start(second, '/app/pacientes/1', '/app/pacientes');
    first.finish();
    await Promise.resolve();
    await Promise.resolve();

    expect([name(avatar), elements.active()]).toEqual(['shared-avatar', '/app/pacientes/1']);

    second.finish();
    await new Promise((resolve) => setTimeout(resolve));

    expect([name(avatar), elements.active()]).toEqual(['', null]);
  });
});
