import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  model,
  output,
  viewChildren,
} from '@angular/core';

@Component({
  selector: 'app-otp-input',
  templateUrl: './otp-input.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OtpInput {
  readonly value = model('');
  readonly length = input(6);
  readonly invalid = input(false);
  readonly label = input('');
  readonly completed = output<string>();

  protected readonly cells = viewChildren<ElementRef<HTMLInputElement>>('cell');
  protected readonly digits = computed(() =>
    Array.from({ length: this.length() }, (_, i) => this.value().charAt(i)),
  );

  protected onInput(event: Event, index: number): void {
    const target = event.target as HTMLInputElement;
    const typed = target.value.replace(/\D/g, '');
    if (!typed) {
      this.#setAt(index, '');
      return;
    }
    if (typed.length > 1) {
      this.#fill(typed, index);
      return;
    }
    this.#setAt(index, typed);
    this.#focus(index + 1);
  }

  protected onKeydown(event: KeyboardEvent, index: number): void {
    if (event.key === 'Backspace' && !this.digits()[index]) {
      event.preventDefault();
      this.#setAt(index - 1, '');
      this.#focus(index - 1);
    } else if (event.key === 'ArrowLeft') {
      this.#focus(index - 1);
    } else if (event.key === 'ArrowRight') {
      this.#focus(index + 1);
    }
  }

  protected onPaste(event: ClipboardEvent, index: number): void {
    const text = event.clipboardData?.getData('text').replace(/\D/g, '') ?? '';
    if (text) {
      event.preventDefault();
      this.#fill(text, index);
    }
  }

  #fill(text: string, from: number): void {
    const chars = this.digits();
    for (let i = 0; i < text.length && from + i < chars.length; i++) {
      chars[from + i] = text[i];
    }
    this.#commit(chars);
    this.#focus(Math.min(from + text.length, chars.length - 1));
  }

  #setAt(index: number, digit: string): void {
    if (index < 0 || index >= this.length()) {
      return;
    }
    const chars = this.digits();
    chars[index] = digit;
    this.#commit(chars);
  }

  #commit(chars: string[]): void {
    const firstGap = chars.findIndex((c) => !c);
    const value = (firstGap === -1 ? chars : chars.slice(0, firstGap)).join('');
    this.value.set(value);
    if (value.length === this.length()) {
      this.completed.emit(value);
    }
  }

  #focus(index: number): void {
    const cell = this.cells()[Math.max(0, Math.min(index, this.length() - 1))]?.nativeElement;
    cell?.focus();
    cell?.select();
  }
}
