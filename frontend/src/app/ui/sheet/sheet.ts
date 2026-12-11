import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { settled } from '../../core/motion/settled';
import { TranslatePipe } from '../../core/i18n/translate-pipe';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-sheet',
  templateUrl: './sheet.html',
  imports: [Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Sheet {
  readonly open = model(false);
  readonly heading = input('');
  readonly subheading = input('');
  readonly width = input(560);
  readonly dismissible = input(true);

  protected readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  readonly #leaving = signal(false);
  protected readonly mounted = computed(() => this.open() || this.#leaving());
  #drag: Drag | null = null;
  #shown = false;
  #run = 0;

  constructor() {
    effect(() => {
      const open = this.open();
      const dialog = this.dialog().nativeElement;
      untracked(() => (open ? this.#show(dialog) : this.#hide(dialog)));
    });
  }

  protected onClose(): void {
    if (!this.dialog().nativeElement.open) {
      this.open.set(false);
    }
  }

  protected onCancel(event: Event): void {
    if (event.cancelable) {
      event.preventDefault();
      if (this.dismissible()) {
        this.open.set(false);
      }
    }
  }

  #show(dialog: HTMLDialogElement): void {
    this.#run++;
    this.#shown = true;
    this.#leaving.set(false);
    delete dialog.dataset['closing'];
    if (!dialog.open) {
      dialog.showModal();
    }
  }

  async #hide(dialog: HTMLDialogElement): Promise<void> {
    if (!this.#shown) {
      return;
    }
    const run = ++this.#run;
    this.#leaving.set(true);
    if (globalThis.CSS?.supports?.('overlay', 'auto')) {
      delete dialog.dataset['closing'];
      dialog.close();
    } else if (dialog.open) {
      dialog.dataset['closing'] = '';
    }
    await settled(dialog);
    if (run !== this.#run) {
      return;
    }
    delete dialog.dataset['closing'];
    dialog.close();
    this.#shown = false;
    this.#leaving.set(false);
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement && this.dismissible()) {
      this.open.set(false);
    }
  }

  protected onDragStart(event: PointerEvent): void {
    const dialog = this.dialog().nativeElement;
    if (
      !this.dismissible() ||
      event.button !== 0 ||
      !matchMedia('(max-width: 639px)').matches ||
      (event.target as Element).closest('button, a, input, select, textarea')
    ) {
      return;
    }
    const handle = event.currentTarget as HTMLElement;
    handle.setPointerCapture(event.pointerId);
    handle.addEventListener('pointermove', this.#onDragMove);
    handle.addEventListener('pointerup', this.#onDragEnd);
    handle.addEventListener('pointercancel', this.#onDragEnd);
    this.#drag = {
      handle,
      pointerId: event.pointerId,
      startY: event.clientY,
      height: dialog.getBoundingClientRect().height,
      offset: 0,
      samples: [{ y: event.clientY, t: event.timeStamp }],
    };
    dialog.style.transition = 'none';
  }

  readonly #onDragMove = (event: PointerEvent): void => {
    const drag = this.#drag;
    if (!drag || event.pointerId !== drag.pointerId) {
      return;
    }
    const delta = event.clientY - drag.startY;
    drag.offset = delta >= 0 ? delta : rubberBand(delta, drag.height);
    drag.samples = [...drag.samples, { y: event.clientY, t: event.timeStamp }].filter(
      (sample) => event.timeStamp - sample.t < 100,
    );
    this.dialog().nativeElement.style.translate = `0 ${drag.offset}px`;
  };

  readonly #onDragEnd = (event: PointerEvent): void => {
    const drag = this.#drag;
    if (!drag || event.pointerId !== drag.pointerId) {
      return;
    }
    this.#drag = null;
    drag.handle.removeEventListener('pointermove', this.#onDragMove);
    drag.handle.removeEventListener('pointerup', this.#onDragEnd);
    drag.handle.removeEventListener('pointercancel', this.#onDragEnd);
    const first = drag.samples[0];
    const last = drag.samples[drag.samples.length - 1];
    const elapsed = last.t - first.t;
    const velocity = elapsed > 0 ? ((last.y - first.y) / elapsed) * 1000 : 0;
    const projected = drag.offset + project(velocity);
    const dialog = this.dialog().nativeElement;
    const dismiss = event.type === 'pointerup' && (projected > drag.height / 2 || velocity > 900);
    if (dismiss) {
      dialog.dataset['closing'] = '';
    }
    dialog.style.transition = '';
    dialog.style.translate = '';
    if (dismiss) {
      this.open.set(false);
    }
  };
}

interface Drag {
  handle: HTMLElement;
  pointerId: number;
  startY: number;
  height: number;
  offset: number;
  samples: { y: number; t: number }[];
}

function rubberBand(overshoot: number, dimension: number): number {
  const constant = 0.55;
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

function project(velocity: number, deceleration = 0.99): number {
  return ((velocity / 1000) * deceleration) / (1 - deceleration);
}
