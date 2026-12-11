import { DestroyRef, effect, inject, signal, untracked } from '@angular/core';

export const CHANGE_MARK_MS = 1200;

export class ChangeMark {
  readonly #visible: () => boolean;
  readonly #pending = signal<{ id: string; key: string } | null>(null);
  #timer: ReturnType<typeof setTimeout> | undefined;

  constructor(visible: () => boolean = () => true) {
    this.#visible = visible;
    effect(() => {
      const pending = this.#pending();
      const visible = this.#visible();
      untracked(() => {
        clearTimeout(this.#timer);
        if (pending && visible) {
          this.#timer = setTimeout(() => this.#pending.set(null), CHANGE_MARK_MS + 200);
        }
      });
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.#timer));
  }

  keyFor(id: string): string | null {
    const pending = this.#pending();
    return pending?.id === id && this.#visible() ? pending.key : null;
  }

  mark(id: string, key: string): void {
    this.#pending.set({ id, key });
  }

  clear(): void {
    this.#pending.set(null);
  }
}
