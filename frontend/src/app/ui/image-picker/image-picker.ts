import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { resizeImage } from '../../core/files/resize-image';
import { Avatar } from '../avatar/avatar';
import { Icon } from '../icon/icon';
import { Spinner } from '../spinner/spinner';

@Component({
  selector: 'app-image-picker',
  template: `
    <label
      class="group relative flex cursor-pointer flex-col items-center gap-2 text-center"
      [class.pointer-events-none]="busy()"
    >
      <span
        class="pressable relative block rounded-full"
        [class.ring-2]="invalid()"
        [class.ring-danger]="invalid()"
      >
        @if (preview() || current()) {
          <app-avatar [src]="preview() ?? current()" [name]="name()" [size]="size()" />
        } @else {
          <span
            class="grid place-items-center rounded-full border-2 border-dashed border-line-strong bg-sunken text-ink-3 transition-colors group-hover:border-brand group-hover:text-brand"
            [style.width.px]="size()"
            [style.height.px]="size()"
          >
            <app-icon name="camera" [size]="size() / 3" />
          </span>
        }
        <span
          class="absolute right-0 bottom-0 grid size-8 place-items-center rounded-full bg-brand text-brand-ink shadow-raised ring-[3px] ring-surface"
        >
          @if (busy()) {
            <app-spinner [size]="14" />
          } @else {
            <app-icon name="camera" [size]="15" />
          }
        </span>
      </span>
      <span class="text-[13px] font-medium text-ink-2">{{ label() }}</span>
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        class="sr-only"
        (change)="onPick($event)"
      />
    </label>
  `,
  imports: [Avatar, Icon, Spinner],
  host: { class: 'inline-flex' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImagePicker {
  readonly value = model<File | null>(null);
  readonly current = input<string | null>(null);
  readonly label = input('');
  readonly name = input('');
  readonly size = input(96);
  readonly invalid = input(false);
  protected readonly preview = signal<string | null>(null);
  protected readonly busy = signal(false);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.#revoke());
  }

  protected async onPick(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }
    this.busy.set(true);
    try {
      const resized = await resizeImage(file);
      this.#revoke();
      this.preview.set(URL.createObjectURL(resized));
      this.value.set(resized);
    } catch {
      this.value.set(file);
    } finally {
      this.busy.set(false);
    }
  }

  #revoke(): void {
    const url = this.preview();
    if (url) {
      URL.revokeObjectURL(url);
    }
  }
}
