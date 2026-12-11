import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Sheet } from './sheet';

@Component({
  imports: [Sheet],
  template: `<app-sheet [(open)]="open" heading="Turno"><p class="body">Contenido</p></app-sheet>`,
})
class Host {
  readonly open = signal(false);
}

type Patched = Record<'showModal' | 'close' | 'getAnimations', unknown>;

describe.each([
  { engine: 'with overlay transitions (Chromium)', overlay: true },
  { engine: 'without overlay transitions (Safari, Firefox)', overlay: false },
])('Sheet $engine', ({ overlay }) => {
  const proto = HTMLDialogElement.prototype as unknown as Patched;
  const original = { showModal: proto.showModal, close: proto.close };
  let exits: (() => void)[];

  beforeEach(() => {
    exits = [];
    vi.spyOn(CSS, 'supports').mockImplementation((property: string) => {
      return property === 'overlay' ? overlay : true;
    });
    proto.showModal = function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    proto.close = function (this: HTMLDialogElement) {
      if (this.hasAttribute('open')) {
        this.removeAttribute('open');
        this.dispatchEvent(new Event('close'));
      }
    };
    proto.getAnimations = function (this: HTMLDialogElement) {
      const leaving = !this.hasAttribute('open') || 'closing' in this.dataset;
      if (!leaving) {
        return [];
      }
      const finished = new Promise<void>((resolve) => exits.push(resolve));
      return [{ effect: { target: this }, finished }];
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Object.assign(proto, original);
    delete proto.getAnimations;
  });

  async function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    return { fixture, dialog, body: () => fixture.nativeElement.querySelector('.body') };
  }

  async function finishExit(fixture: { whenStable(): Promise<unknown> }) {
    exits.splice(0).forEach((resolve) => resolve());
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }

  it('keeps its content while it leaves and removes it after the exit', async () => {
    const { fixture, dialog, body } = await setup();
    expect(body()).not.toBeNull();

    fixture.componentInstance.open.set(false);
    await fixture.whenStable();

    expect(dialog.open).toBe(!overlay);
    expect(body()).not.toBeNull();

    await finishExit(fixture);

    expect(dialog.open).toBe(false);
    expect(dialog.dataset['closing']).toBeUndefined();
    expect(body()).toBeNull();
  });

  it('stays open when reopened in the middle of the exit', async () => {
    const { fixture, dialog, body } = await setup();
    fixture.componentInstance.open.set(false);
    await fixture.whenStable();

    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    await finishExit(fixture);

    expect(dialog.open).toBe(true);
    expect(dialog.dataset['closing']).toBeUndefined();
    expect(body()).not.toBeNull();
  });

  it('animates out on Escape instead of cutting the content', async () => {
    const { fixture, dialog, body } = await setup();
    const escape = new Event('cancel', { cancelable: true });

    dialog.dispatchEvent(escape);
    await fixture.whenStable();

    expect(escape.defaultPrevented).toBe(true);
    expect(fixture.componentInstance.open()).toBe(false);
    expect(body()).not.toBeNull();

    await finishExit(fixture);

    expect(dialog.open).toBe(false);
    expect(body()).toBeNull();
  });
});
