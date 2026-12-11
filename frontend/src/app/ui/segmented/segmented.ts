import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { Icon } from '../icon/icon';
import { SegmentOption } from './segment-option';

@Component({
  selector: 'app-segmented',
  templateUrl: './segmented.html',
  imports: [Icon],
  host: { class: 'block max-w-full' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Segmented<T extends string = string> {
  readonly options = input.required<readonly SegmentOption<T>[]>();
  readonly value = model.required<T>();
  readonly label = input('');
  readonly size = input<'sm' | 'md'>('md');
  readonly stretch = input(false);

  protected readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('option');
  protected readonly group = viewChild.required<ElementRef<HTMLElement>>('group');
  readonly #groupWidth = signal(0);
  protected readonly pill = signal<{ x: number; width: number; ready: boolean }>({
    x: 0,
    width: 0,
    ready: false,
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') {
        return;
      }
      const observer = new ResizeObserver(([entry]) =>
        this.#groupWidth.set(entry.contentRect.width),
      );
      observer.observe(this.group().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    afterRenderEffect({
      read: () => {
        this.#groupWidth();
        const index = this.options().findIndex((o) => o.value === this.value());
        const button = this.buttons()[index]?.nativeElement;
        if (!button) {
          return;
        }
        const next = {
          x: button.offsetLeft,
          width: button.offsetWidth,
          ready: button.offsetWidth > 0,
        };
        const current = untracked(this.pill);
        if (current.x !== next.x || current.width !== next.width || current.ready !== next.ready) {
          this.pill.set(next);
        }
        const scroller = button.parentElement;
        if (button.scrollIntoView && scroller && scroller.scrollWidth > scroller.clientWidth) {
          button.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
        }
      },
    });
  }

  optionElement(value: T): HTMLElement | undefined {
    const index = this.options().findIndex((o) => o.value === value);
    return this.buttons()[index]?.nativeElement;
  }

  protected select(value: T): void {
    this.value.set(value);
  }

  protected onKey(event: KeyboardEvent, index: number): void {
    const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!delta) {
      return;
    }
    event.preventDefault();
    const options = this.options();
    const next = (index + delta + options.length) % options.length;
    this.select(options[next].value);
    this.buttons()[next]?.nativeElement.focus();
  }
}
