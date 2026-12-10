import { Directive, ElementRef, afterNextRender, inject, input } from '@angular/core';

@Directive({ selector: '[appAutofocus]' })
export class Autofocus {
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly appAutofocus = input<boolean | ''>(true);

  constructor() {
    afterNextRender(() => {
      if (this.appAutofocus() !== false && matchMedia('(pointer: fine)').matches) {
        this.#host.nativeElement.focus({ preventScroll: true });
      }
    });
  }
}
