import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  input,
  model,
  viewChild,
} from '@angular/core';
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
  #drag: Drag | null = null;

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.open() && !dialog.open) {
        dialog.showModal();
      } else if (!this.open() && dialog.open) {
        dialog.close();
      }
    });
  }

  protected onClose(): void {
    this.open.set(false);
  }

  protected onCancel(event: Event): void {
    if (!this.dismissible()) {
      event.preventDefault();
    }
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
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
    this.#drag = {
      pointerId: event.pointerId,
      startY: event.clientY,
      height: dialog.getBoundingClientRect().height,
      offset: 0,
      samples: [{ y: event.clientY, t: event.timeStamp }],
    };
    dialog.style.transition = 'none';
  }

  protected onDragMove(event: PointerEvent): void {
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
  }

  protected onDragEnd(event: PointerEvent): void {
    const drag = this.#drag;
    if (!drag || event.pointerId !== drag.pointerId) {
      return;
    }
    this.#drag = null;
    const first = drag.samples[0];
    const last = drag.samples[drag.samples.length - 1];
    const elapsed = last.t - first.t;
    const velocity = elapsed > 0 ? ((last.y - first.y) / elapsed) * 1000 : 0;
    const projected = drag.offset + project(velocity);
    const dialog = this.dialog().nativeElement;
    dialog.style.transition = '';
    dialog.style.translate = '';
    if (event.type === 'pointerup' && (projected > drag.height / 2 || velocity > 900)) {
      this.open.set(false);
    }
  }
}

interface Drag {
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
