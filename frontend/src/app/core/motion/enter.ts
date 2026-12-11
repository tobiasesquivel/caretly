import { Directive, ElementRef, OnInit, booleanAttribute, inject, input } from '@angular/core';

@Directive({ selector: '[appEnter]' })
export class Enter implements OnInit {
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly animate = input(true, { alias: 'appEnter', transform: booleanAttribute });

  ngOnInit(): void {
    if (this.animate()) {
      this.#host.nativeElement.classList.add('enter');
    }
  }
}
