import { Directive, computed, inject, input } from '@angular/core';
import { SharedElements, sharedName } from './shared-elements';
import { SharedPart } from './shared-part';

@Directive({
  selector: '[appShared]',
  host: {
    '[attr.data-shared]': 'appShared()',
    '[attr.data-shared-part]': 'sharedPart()',
    '[style.view-transition-name]': 'name()',
  },
})
export class SharedElement {
  readonly #shared = inject(SharedElements);
  readonly appShared = input.required<string>();
  readonly sharedPart = input.required<SharedPart>();
  protected readonly name = computed(() =>
    this.appShared() && this.#shared.active() === this.appShared()
      ? sharedName(this.sharedPart())
      : null,
  );
}
